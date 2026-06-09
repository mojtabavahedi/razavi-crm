/** Application-wide enums. Keep values stable — they map to the backend API. */

export const ROLE = {
  /** مدیر سیستم — full access to everything. */
  ADMIN: 'admin',
  /** مشاور حقوقی — full access like admin, but read-only in user management. */
  LEGAL: 'legal',
  /** مشاور ارشد — own data + own team, and can manage their own agents. */
  SENIOR: 'senior',
  /** مشاور — own data only. */
  AGENT: 'agent',
} as const
export type Role = (typeof ROLE)[keyof typeof ROLE]

/** Role hierarchy weight — higher number means more access.
 *  agent (مشاور) < senior (مشاور ارشد) < admin/legal (دسترسی کامل).
 *  Legal shares the top level so it passes every `minRole` gate; the
 *  user-management screen separately restricts it to read-only. */
export const ROLE_LEVEL: Record<Role, number> = {
  [ROLE.AGENT]: 1,
  [ROLE.SENIOR]: 2,
  [ROLE.LEGAL]: 3,
  [ROLE.ADMIN]: 3,
}

/** Roles with full cross-feature access (see everything, edit everything).
 *  The only carve-out is that `legal` is read-only in user management. */
export function isFullAccessRole(role: Role): boolean {
  return role === ROLE.ADMIN || role === ROLE.LEGAL
}

export const PROPERTY_TYPE = {
  APARTMENT: 'apartment',
  VILLA: 'villa', // ویلایی
  OLD_HOUSE: 'old_house', // کلنگی
  LAND: 'land',
  COMMERCIAL: 'commercial',
  OFFICE: 'office',
} as const
export type PropertyType = (typeof PROPERTY_TYPE)[keyof typeof PROPERTY_TYPE]

/** Sale vs. rent listing. `full_mortgage` (رهن کامل) is a rent deal with no
 *  monthly rent — the whole consideration is the deposit. */
export const TRANSACTION_TYPE = {
  SALE: 'sale',
  RENT: 'rent',
  FULL_MORTGAGE: 'full_mortgage', // رهن کامل
} as const
export type TransactionType =
  (typeof TRANSACTION_TYPE)[keyof typeof TRANSACTION_TYPE]

/** Deals priced/handled like a rental (اجاره و رهن کامل): they use deposit/rent
 *  fields rather than a sale price. Full mortgage (رهن کامل) is a rent deal with
 *  no monthly rent. Sale (`sale`) is the only non-rent-like type. */
export function isRentLikeTransaction(type: TransactionType): boolean {
  return type !== TRANSACTION_TYPE.SALE
}

/** Ownership document type (نوع سند). */
export const DOCUMENT_STATUS = {
  SINGLE_PAGE: 'single_page', // تک‌برگ
  BOOKLET: 'booklet', // منگوله‌دار / دفترچه‌ای
  LEGAL: 'legal', // قولنامه‌ای / وکالتی
} as const
export type DocumentStatus =
  (typeof DOCUMENT_STATUS)[keyof typeof DOCUMENT_STATUS]

/** Listing lifecycle status. */
export const LISTING_STATUS = {
  ACTIVE: 'active',
  RESERVED: 'reserved',
  SOLD: 'sold',
  ARCHIVED: 'archived',
} as const
export type ListingStatus =
  (typeof LISTING_STATUS)[keyof typeof LISTING_STATUS]

export const LEAD_STAGE = {
  NEW: 'new',
  CONTACTED: 'contacted',
  VISIT: 'visit',
  NEGOTIATION: 'negotiation',
  WON: 'won',
  LOST: 'lost',
} as const
export type LeadStage = (typeof LEAD_STAGE)[keyof typeof LEAD_STAGE]

/** Six-stage sales pipeline used by the Kanban board (مشتری ثبت‌شده → تماس با
 *  مالک → تماس با مشتری → بازدید → مذاکره → قرارداد). Values are stable for the
 *  backend; order defines the left-to-right (RTL: right-to-left) column
 *  sequence. `registered` is where a freshly-registered customer lands. */
export const PIPELINE_STAGE = {
  /** «ثبت اولیه» — a quick pre-funnel registration. The customer isn't shown on
   *  the Kanban board until their requirement is completed and they're moved
   *  into «درخواست باز». Not part of `PIPELINE_STAGES` (no column). */
  INITIAL: 'initial',
  /** «درخواست باز» — a freshly-registered (raw) customer awaiting a suitable file. */
  REGISTERED: 'registered',
  /** «فایل مناسب با مشتری» — a suitable file has been found/assigned for them. */
  MATCHED_FILE: 'matched_file',
  CONTACT_OWNER: 'contact_owner',
  CONTACT_CUSTOMER: 'contact_customer',
  VISIT: 'visit',
  NEGOTIATE: 'negotiate',
  CONTRACT: 'contract',
} as const
export type PipelineStage = (typeof PIPELINE_STAGE)[keyof typeof PIPELINE_STAGE]

/** Ordered list of pipeline stages — drives the Kanban columns. */
export const PIPELINE_STAGES: PipelineStage[] = [
  PIPELINE_STAGE.REGISTERED,
  PIPELINE_STAGE.MATCHED_FILE,
  PIPELINE_STAGE.CONTACT_OWNER,
  PIPELINE_STAGE.CONTACT_CUSTOMER,
  PIPELINE_STAGE.VISIT,
  PIPELINE_STAGE.NEGOTIATE,
  PIPELINE_STAGE.CONTRACT,
]

/** True for stages that are actual funnel columns (excludes the pre-funnel
 *  «ثبت اولیه»). Used to keep initial registrations out of the board, funnel,
 *  reminders and follow-ups. */
export function isFunnelStage(stage: PipelineStage): boolean {
  return PIPELINE_STAGES.includes(stage)
}

/** How far along the funnel a stage is, as a 0–100 percent (registered = 0,
 *  contract = 100). Drives the «درصد پیشرفت» shown on cards, columns and the
 *  team view. */
export function stageProgress(stage: PipelineStage): number {
  const idx = PIPELINE_STAGES.indexOf(stage)
  if (idx < 0) return 0
  return Math.round((idx / (PIPELINE_STAGES.length - 1)) * 100)
}

/** Where a customer lead originated. */
export const CUSTOMER_SOURCE = {
  REFERRAL: 'referral', // معرفی
  WEBSITE: 'website', // وب‌سایت
  CAMPAIGN: 'campaign', // تبلیغات
  WALK_IN: 'walk_in', // مراجعه حضوری
  SOCIAL: 'social', // شبکه‌های اجتماعی
} as const
export type CustomerSource =
  (typeof CUSTOMER_SOURCE)[keyof typeof CUSTOMER_SOURCE]

/** Kind of logged interaction with a customer. */
export const INTERACTION_TYPE = {
  CALL: 'call', // تماس
  VISIT: 'visit', // بازدید
  NOTE: 'note', // یادداشت
  MEETING: 'meeting', // جلسه
} as const
export type InteractionType =
  (typeof INTERACTION_TYPE)[keyof typeof INTERACTION_TYPE]

/** Direction of an archived SMS. */
export const SMS_DIRECTION = {
  OUTBOUND: 'outbound', // ارسالی
  INBOUND: 'inbound', // دریافتی
} as const
export type SmsDirection = (typeof SMS_DIRECTION)[keyof typeof SMS_DIRECTION]

/** Contract lifecycle status (وضعیت قرارداد). A deal starts as a draft (while
 *  its approval is pending), becomes signed once fully approved, or cancelled
 *  if rejected. */
export const CONTRACT_STATUS = {
  DRAFT: 'draft', // پیش‌نویس
  SIGNED: 'signed', // منعقدشده
  CANCELLED: 'cancelled', // فسخ‌شده
} as const
export type ContractStatus =
  (typeof CONTRACT_STATUS)[keyof typeof CONTRACT_STATUS]

/** Account status for a managed user (فعال / غیرفعال). */
export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
} as const
export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS]

/** Multi-step approval state for a deal that reached the contract stage.
 *  Routing depends on who moved it: agent → senior → admin; senior → admin;
 *  admin → auto-approved. */
export const APPROVAL_STATUS = {
  PENDING_SENIOR: 'pending_senior', // در انتظار تأیید مشاور ارشد
  PENDING_ADMIN: 'pending_admin', // در انتظار تأیید مدیر سیستم
  APPROVED: 'approved', // تأییدشده / نهایی
  REJECTED: 'rejected', // ردشده
} as const
export type ApprovalStatus =
  (typeof APPROVAL_STATUS)[keyof typeof APPROVAL_STATUS]

/** The two non-final approval states — a deal is still "in انتظار" while in
 *  either of these. Once it leaves them (approved/rejected) it drops off the
 *  approvals queue and the pipeline contract column. */
export const PENDING_APPROVAL_STATUSES: ApprovalStatus[] = [
  APPROVAL_STATUS.PENDING_SENIOR,
  APPROVAL_STATUS.PENDING_ADMIN,
]

/** True while an approval is still awaiting a decision. */
export function isPendingApproval(status: ApprovalStatus): boolean {
  return PENDING_APPROVAL_STATUSES.includes(status)
}

/** Kind of action recorded in the user activity log. */
export const ACTIVITY_ACTION = {
  LOGIN: 'login',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  CONTRACT: 'contract',
} as const
export type ActivityAction =
  (typeof ACTIVITY_ACTION)[keyof typeof ACTIVITY_ACTION]
