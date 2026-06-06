import type { ContractStatus, Role, TransactionType } from '@/types/enums'

/** A signatory on the contract. For a sale this is buyer/seller; for a rent it
 *  is lessor (موجر) / tenant (مستأجر). */
export interface ContractParty {
  /** Full legal name. */
  name: string
  /** National ID (کد ملی) — optional in draft. */
  nationalId?: string
  phone: string
}

/** A signed (or draft) deal between two parties over a property. Commission is
 *  not stored — it is derived from the amounts via `computeCommission` so a rate
 *  change recomputes every contract consistently. */
export interface Contract {
  id: string
  /** Human-facing contract number (شماره قرارداد). */
  number: string
  /** Deal kind — drives which amount fields apply and the commission formula. */
  type: TransactionType
  status: ContractStatus
  propertyId: string
  propertyTitle: string
  /** File number / code of the linked property (شماره فایل ملک, e.g. RZ-1007).
   *  Denormalized like `propertyTitle` so the list/PDF render it without a
   *  second fetch. */
  propertyCode?: string
  /** فروشنده (sale) / موجر (rent). */
  seller: ContractParty
  /** خریدار (sale) / مستأجر (rent). */
  buyer: ContractParty
  /** Owning advisor. */
  agentId: string
  agentName: string
  /** Sale price (تومان) — set for `sale`. */
  price?: number
  /** Deposit / رهن (تومان) — set for `rent`. */
  deposit?: number
  /** Monthly rent / اجاره (تومان) — set for `rent`. */
  rent?: number
  /** Per-side agency commission rate actually applied (overridable default). */
  commissionRate: number
  /** Advisor's cut of the agency commission, 0–1. */
  agentSharePercent: number
  /** Contract date (ISO). */
  signedAt: string
  createdAt: string
  note?: string
}

/** Filter set for the contract archive list. */
export interface ContractFilters {
  search?: string
  type?: TransactionType
  status?: ContractStatus
  agentId?: string
  /** Filter by the owning advisor's role (مشاور / مشاور ارشد) rather than a
   *  specific advisor. Only `agent` and `senior` are offered in the UI. */
  agentRole?: Role
  /** Ownership scope — restrict to these advisor ids (set by the page from the
   *  current user's data scope). Undefined = no ownership restriction. */
  agentIds?: string[]
  page?: number
  perPage?: number
}
