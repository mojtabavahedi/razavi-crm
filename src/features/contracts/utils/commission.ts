import {
  isRentLikeTransaction,
  type TransactionType,
} from '@/types/enums'
import type { Contract } from '../types/contract.types'

/** Agency commission tariff (تعرفه کمیسیون). Values follow the common Iranian
 *  real-estate convention and are kept here as the single source of truth so the
 *  form, the PDF, and the settlement report all agree.
 *
 *  - Sale (خرید و فروش): 0.5% of the transaction value from each side.
 *  - Rent (رهن و اجاره): 25% of one month's rent-equivalent from each side,
 *    where the deposit is converted to a monthly rent figure at
 *    `DEPOSIT_TO_RENT_RATE` (هر ۱۰۰ میلیون رهن ≈ ۳٪).
 *  - VAT (مالیات بر ارزش افزوده) is added on top of the agency commission at the
 *    statutory Iranian rate of 9% (نرخ قانونی مالیات بر ارزش افزوده). */
export const SALE_COMMISSION_RATE = 0.005
export const RENT_COMMISSION_RATE = 0.25
export const DEPOSIT_TO_RENT_RATE = 0.03
export const VAT_RATE = 0.09
/** Default share of the agency commission paid to the closing advisor. */
export const DEFAULT_AGENT_SHARE = 0.4
/** Override share a senior advisor earns on each deal closed by an advisor on
 *  their team (پورسانت سرپرستی), as a fraction of the agency commission. */
export const SENIOR_OVERRIDE_SHARE = 0.1

/** Default per-side commission rate for a deal type. Rent-like deals (اجاره و
 *  رهن کامل) use the rent tariff; an outright sale uses the sale tariff. */
export function defaultCommissionRate(type: TransactionType): number {
  return isRentLikeTransaction(type)
    ? RENT_COMMISSION_RATE
    : SALE_COMMISSION_RATE
}

export interface CommissionBreakdown {
  /** Amount the per-side rate is applied to (price, or rent-equivalent). */
  base: number
  /** Commission charged to one party. */
  perSide: number
  /** فروشنده / موجر share. */
  sellerShare: number
  /** خریدار / مستأجر share. */
  buyerShare: number
  /** Agency commission before VAT (both sides). */
  subtotal: number
  vat: number
  /** Total payable to the agency including VAT. */
  total: number
  /** Closing advisor's cut of the agency commission. */
  agentShare: number
}

/** Inputs needed to price a deal — a subset of `Contract`, so it also works for
 *  the live preview in the form before a contract exists. */
type CommissionInput = Pick<
  Contract,
  | 'type'
  | 'price'
  | 'deposit'
  | 'rent'
  | 'commissionRate'
  | 'agentSharePercent'
>

/** Compute the full commission breakdown for a deal. Pure — no side effects. */
export function computeCommission(input: CommissionInput): CommissionBreakdown {
  const base = isRentLikeTransaction(input.type)
    ? (input.rent ?? 0) + (input.deposit ?? 0) * DEPOSIT_TO_RENT_RATE
    : input.price ?? 0

  const perSide = Math.round(base * input.commissionRate)
  const subtotal = perSide * 2
  const vat = Math.round(subtotal * VAT_RATE)
  const total = subtotal + vat
  const agentShare = Math.round(subtotal * input.agentSharePercent)

  return {
    base,
    perSide,
    sellerShare: perSide,
    buyerShare: perSide,
    subtotal,
    vat,
    total,
    agentShare,
  }
}
