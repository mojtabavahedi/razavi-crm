import { LISTING_STATUS, PIPELINE_STAGE } from '@/types/enums'
import type { Property } from '@/features/properties/types/property.types'
import type { Customer } from '@/features/customers/types/customer.types'
import {
  isRequirementComplete,
  matchProperties,
} from '@/features/customers/utils/matchProperties'

/** One customer whose registered need matches a property, with the score. */
export interface CustomerMatch {
  customer: Customer
  score: number
}

/** A free property file paired with the customers whose open request it fits,
 *  ranked best-first. */
export interface PropertyNeedsMatch {
  property: Property
  customers: CustomerMatch[]
}

/** Customers eligible for matching: those with an open request (مرحله «درخواست
 *  باز») and a complete requirement the matcher can act on. A customer already
 *  moved into the funnel (matched to a file) is excluded. */
function eligibleCustomers(customers: Customer[]): Customer[] {
  return customers.filter(
    (c) =>
      c.stage === PIPELINE_STAGE.REGISTERED &&
      !c.matchedPropertyId &&
      isRequirementComplete(c.requirement),
  )
}

/** Free files no advisor is working on yet: «آزاد» (active) and not already
 *  matched to a customer. */
function freeFiles(properties: Property[], customers: Customer[]): Property[] {
  const matched = new Set(
    customers.map((c) => c.matchedPropertyId).filter(Boolean) as string[],
  )
  return properties.filter(
    (p) => p.status === LISTING_STATUS.ACTIVE && !matched.has(p.id),
  )
}

/** Core of the needs-matching system (#6): for every free file, rank the
 *  registered customers whose need it fits. Only files with at least one match
 *  are returned, ordered by how many customers they fit. Pure + data-driven, so
 *  it re-computes automatically whenever a file or customer changes. */
export function buildNeedsMatches(
  properties: Property[],
  customers: Customer[],
): PropertyNeedsMatch[] {
  const eligible = eligibleCustomers(customers)
  return freeFiles(properties, customers)
    .map((property) => {
      const matches: CustomerMatch[] = []
      for (const c of eligible) {
        const [hit] = matchProperties([property], c.requirement, 1)
        if (hit) matches.push({ customer: c, score: hit.score })
      }
      matches.sort((a, b) => b.score - a.score)
      return { property, customers: matches }
    })
    .filter((m) => m.customers.length > 0)
    .sort((a, b) => b.customers.length - a.customers.length)
}

/** Number of free files that fit at least one registered customer — drives the
 *  top of the dashboard sales funnel (#7). */
export function matchedFilesCount(
  properties: Property[],
  customers: Customer[],
): number {
  return buildNeedsMatches(properties, customers).length
}
