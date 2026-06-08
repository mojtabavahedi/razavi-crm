import type {
  PropertyType,
  DocumentStatus,
  TransactionType,
  ListingStatus,
} from '@/types/enums'

export interface GeoPoint {
  lat: number
  lng: number
}

export interface Property {
  id: string
  code: string
  title: string
  description?: string
  /** Sale price (تومان). Set for sale listings. */
  price?: number
  /** Deposit amount (مبلغ رهن، تومان). Set for rent listings. */
  deposit?: number
  /** Monthly rent amount (مبلغ اجاره، تومان). Set for rent listings. */
  rent?: number
  /** Built area in square meters. */
  area: number
  rooms: number
  propertyType: PropertyType
  documentStatus: DocumentStatus
  transactionType: TransactionType
  status: ListingStatus
  /** District / region name (منطقه). */
  region: string
  address: string
  location?: GeoPoint
  imageUrl?: string
  /** Owner (مالک) contact details. Hidden in the UI until the file is allocated
   *  to the viewing advisor (or the viewer has full access) — requirement #7. */
  ownerName?: string
  ownerPhone?: string
  /** Primary owning advisor (مشاور) — the agent who registered the file (or the
   *  first one it was allocated to). Drives ownership-based access scoping. */
  agentId?: string
  /** All advisors the file is allocated to (تخصیص فایل به چند مشاور). Includes
   *  the primary owner; any listed advisor sees the file in their scope. */
  assignedAgentIds?: string[]
  /** When true the file is allocated to every advisor (گزینه «همه»). */
  assignedToAll?: boolean
  createdAt: string
}

/** Input for allocating a file (تخصیص فایل). Either to a specific set of
 *  advisors, or to every advisor when `all` is true. */
export interface PropertyAssignment {
  /** Selected advisor ids (ignored when `all` is true). */
  agentIds: string[]
  /** Allocate the file to every advisor. */
  all: boolean
}

/** Combined filter set for the listing page. */
export interface PropertyFilters {
  search?: string
  minPrice?: number
  maxPrice?: number
  /** Combined sale-price OR monthly-rent range, used in the "all" mode where
   *  both sale and rent listings are shown together. */
  minAmount?: number
  maxAmount?: number
  minDeposit?: number
  maxDeposit?: number
  minRent?: number
  maxRent?: number
  minArea?: number
  maxArea?: number
  region?: string
  propertyType?: PropertyType
  documentStatus?: DocumentStatus
  transactionType?: TransactionType
  /** Ownership scope — restrict to these advisor ids (set by the page from the
   *  current user's data scope). Omitted/undefined = no ownership restriction. */
  agentIds?: string[]
  /** Visibility cap (سقف ارزش فایل): a plain advisor only sees files whose value
   *  is at or below this amount (set by their senior). Undefined = no cap. */
  maxValue?: number
  page?: number
  perPage?: number
}
