import { LISTING_STATUS } from '@/types/enums'
import type { Property } from '@/features/properties/types/property.types'
import type {
  CustomerRequirement,
  MatchReason,
  PropertyMatch,
} from '../types/customer.types'

/** Relative weight of each *scored* requirement dimension; the sum is
 *  normalized to 100. Transaction type (sale/rent) is intentionally NOT here —
 *  it is a hard gate in `matchProperties`, not a soft score, so a buyer never
 *  sees rent listings and vice-versa. */
const WEIGHTS = {
  propertyType: 30,
  region: 25,
  budget: 20,
  area: 15,
  rooms: 10,
} as const

/** A customer's requirement is "complete" once it carries enough to act on: a
 *  deal type, a property type, at least one preferred region and a budget bound.
 *  Used to keep half-filled requests out of the «درخواست باز» column (#6a). */
export function isRequirementComplete(r: CustomerRequirement): boolean {
  return Boolean(
    r.transactionType &&
      r.propertyType &&
      r.regions.length > 0 &&
      ((r.budgetMin ?? 0) > 0 || (r.budgetMax ?? 0) > 0),
  )
}

const TOTAL = Object.values(WEIGHTS).reduce((a, b) => a + b, 0)

/** The amount a budget compares against: sale price, or deposit (رهن) for rent. */
function listingAmount(p: Property): number | undefined {
  return p.price ?? p.deposit
}

/** Score one property (0–100) against a customer's requirement and collect the
 *  codes of the dimensions that matched (used for the "why" chips). An unset
 *  preference counts as satisfied — a blank brief shouldn't filter anything out.
 *  Assumes the property already passed the transaction-type gate. */
function scoreProperty(
  p: Property,
  req: CustomerRequirement,
): { score: number; reasons: MatchReason[] } {
  let points = 0
  const reasons: MatchReason[] = []

  // Transaction type is a precondition (gated in `matchProperties`); surface it
  // as a confirming chip when the customer specified one, without scoring it.
  if (req.transactionType) reasons.push('transactionType')

  // Property type.
  if (!req.propertyType) {
    points += WEIGHTS.propertyType
  } else if (p.propertyType === req.propertyType) {
    points += WEIGHTS.propertyType
    reasons.push('propertyType')
  }

  // Region / district.
  if (req.regions.length === 0) {
    points += WEIGHTS.region
  } else if (req.regions.includes(p.region)) {
    points += WEIGHTS.region
    reasons.push('region')
  }

  // Budget window.
  const amount = listingAmount(p)
  const hasBudget = req.budgetMin != null || req.budgetMax != null
  if (!hasBudget) {
    points += WEIGHTS.budget
  } else if (amount != null) {
    const aboveMin = req.budgetMin == null || amount >= req.budgetMin
    const belowMax = req.budgetMax == null || amount <= req.budgetMax
    if (aboveMin && belowMax) {
      points += WEIGHTS.budget
      reasons.push('budget')
    }
  }

  // Area window.
  const hasArea = req.minArea != null || req.maxArea != null
  if (!hasArea) {
    points += WEIGHTS.area
  } else {
    const aboveMin = req.minArea == null || p.area >= req.minArea
    const belowMax = req.maxArea == null || p.area <= req.maxArea
    if (aboveMin && belowMax) {
      points += WEIGHTS.area
      reasons.push('area')
    }
  }

  // Minimum rooms.
  if (req.minRooms == null) {
    points += WEIGHTS.rooms
  } else if (p.rooms >= req.minRooms) {
    points += WEIGHTS.rooms
    reasons.push('rooms')
  }

  return { score: Math.round((points / TOTAL) * 100), reasons }
}

/** Minimum score (out of 100) for a property to be shown as a suggestion. */
const THRESHOLD = 50

/** Rank the property bank against a customer's requirement and return the best
 *  suggestions. Hard gates (a property must pass all of these to be considered):
 *   - not sold / archived
 *   - if the customer specified a transaction type (خرید vs اجاره), the listing
 *     must be of that exact type — a buyer never sees rent files and vice-versa. */
export function matchProperties(
  properties: Property[],
  req: CustomerRequirement,
  limit = 6,
): PropertyMatch[] {
  return properties
    .filter((p) => {
      if (p.status === LISTING_STATUS.SOLD || p.status === LISTING_STATUS.ARCHIVED)
        return false
      if (req.transactionType && p.transactionType !== req.transactionType)
        return false
      return true
    })
    .map((property) => ({ property, ...scoreProperty(property, req) }))
    .filter((m) => m.score >= THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
