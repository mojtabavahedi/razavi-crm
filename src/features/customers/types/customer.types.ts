import type {
  CustomerSource,
  InteractionType,
  PipelineStage,
  PropertyType,
  Role,
  SmsDirection,
  TransactionType,
} from '@/types/enums'

/** What the customer is looking for. Drives Smart Matching against the
 *  property bank — every field is optional so a half-filled brief still
 *  produces (looser) suggestions. */
export interface CustomerRequirement {
  transactionType?: TransactionType
  propertyType?: PropertyType
  /** Preferred districts (منطقه). Empty = no district preference. */
  regions: string[]
  minRooms?: number
  minArea?: number
  maxArea?: number
  /** Budget bounds in تومان. For sale this is the price; for rent it is the
   *  deposit (رهن) ceiling. */
  budgetMin?: number
  budgetMax?: number
  note?: string
}

export interface Customer {
  id: string
  fullName: string
  phone: string
  email?: string
  source: CustomerSource
  stage: PipelineStage
  /** Owning advisor (مشاور). */
  assignedAgentId: string
  assignedAgentName: string
  requirement: CustomerRequirement
  /** Comprehensive history (سابقه جامع): number of previous deals, the exact
   *  referrer (معرف), and place of residence (محل سکونت). Shown on the profile. */
  pastDealsCount?: number
  referrerName?: string
  residence?: string
  createdAt: string
  lastContactAt?: string
}

/** A logged touch-point with the customer (call / visit / note / meeting). */
export interface Interaction {
  id: string
  customerId: string
  type: InteractionType
  /** Free-text summary of what happened. */
  body: string
  agentName: string
  /** For a visit, the property that was shown. */
  propertyId?: string
  propertyTitle?: string
  createdAt: string
}

/** An archived SMS to/from the customer. */
export interface SmsMessage {
  id: string
  customerId: string
  direction: SmsDirection
  body: string
  createdAt: string
}

/** Lightweight advisor reference for the assignment select & pipeline filter. */
export interface Agent {
  id: string
  name: string
  /** The senior advisor who manages this agent (org chart). Undefined for a
   *  senior/top-level advisor. Drives team-based data scoping. */
  managerId?: string
  /** Visibility cap (سقف ارزش فایل) set by the senior: this advisor only sees
   *  property files at or below this value. Undefined = no cap. */
  maxFileValue?: number
}

/** Filter set for the customer list page. */
export interface CustomerFilters {
  search?: string
  stage?: PipelineStage
  source?: CustomerSource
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

/** Requirement dimensions that can contribute to a Smart Matching score; also
 *  the key suffixes under `customers:match.reasons`. */
export type MatchReason =
  | 'transactionType'
  | 'propertyType'
  | 'region'
  | 'budget'
  | 'area'
  | 'rooms'

/** A property suggestion with its computed match score (0–100). */
export interface PropertyMatch {
  property: import('@/features/properties/types/property.types').Property
  score: number
  /** Which dimensions matched — rendered as "why" chips. */
  reasons: MatchReason[]
}
