/** Application-wide enums. Keep values stable — they map to the backend API. */

export const ROLE = {
  /** مدیر سیستم — full access to everything. */
  ADMIN: 'admin',
  /** مشاور ارشد — own data + own team, and can manage their own agents. */
  SENIOR: 'senior',
  /** مشاور — own data only. */
  AGENT: 'agent',
} as const
export type Role = (typeof ROLE)[keyof typeof ROLE]

/** Role hierarchy weight — higher number means more access.
 *  agent (مشاور) < senior (مشاور ارشد) < admin (مدیر سیستم) */
export const ROLE_LEVEL: Record<Role, number> = {
  [ROLE.AGENT]: 1,
  [ROLE.SENIOR]: 2,
  [ROLE.ADMIN]: 3,
}

export const PROPERTY_TYPE = {
  APARTMENT: 'apartment',
  VILLA: 'villa',
  LAND: 'land',
  COMMERCIAL: 'commercial',
  OFFICE: 'office',
} as const
export type PropertyType = (typeof PROPERTY_TYPE)[keyof typeof PROPERTY_TYPE]

/** Sale vs. rent listing. */
export const TRANSACTION_TYPE = {
  SALE: 'sale',
  RENT: 'rent',
} as const
export type TransactionType =
  (typeof TRANSACTION_TYPE)[keyof typeof TRANSACTION_TYPE]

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

/** Four-stage sales pipeline used by the Kanban board (تماس اولیه → بازدید →
 *  مذاکره → قرارداد). Values are stable for the backend; order defines the
 *  left-to-right (RTL: right-to-left) column sequence. */
export const PIPELINE_STAGE = {
  CONTACT: 'contact',
  VISIT: 'visit',
  NEGOTIATE: 'negotiate',
  CONTRACT: 'contract',
} as const
export type PipelineStage = (typeof PIPELINE_STAGE)[keyof typeof PIPELINE_STAGE]

/** Ordered list of pipeline stages — drives the Kanban columns. */
export const PIPELINE_STAGES: PipelineStage[] = [
  PIPELINE_STAGE.CONTACT,
  PIPELINE_STAGE.VISIT,
  PIPELINE_STAGE.NEGOTIATE,
  PIPELINE_STAGE.CONTRACT,
]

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
