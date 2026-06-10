import type { ActivityAction, Role, UserStatus } from '@/types/enums'

/** A user account managed from the admin panel. Distinct from the `User` in
 *  auth.types (which models the *current* session) — this one carries the
 *  account lifecycle fields admins edit. */
export interface ManagedUser {
  id: string
  fullName: string
  email: string
  phone?: string
  role: Role
  status: UserStatus
  /** The senior advisor who manages this user (org chart). A senior only sees
   *  and manages users whose `managerId` is their own id. */
  managerId?: string
  createdAt: string
  /** Last time the user was active (for the list + "غیرفعال" detection). */
  lastActiveAt?: string
  /** Visibility cap (سقف ارزش فایل) for a regular advisor: they only see files
   *  at or below this value. Set by their senior. Undefined = no cap. */
  maxFileValue?: number
}

/** The kind of object an activity touched, so the log can read e.g. «ایجاد
 *  مشتری» / «حذف فایل ملک» instead of a generic «… رکورد». */
export type ActivityEntity = 'customer' | 'property' | 'contract' | 'user'

/** One entry in a user's activity log. */
export interface ActivityLogEntry {
  id: string
  userId: string
  action: ActivityAction
  /** What kind of object the action touched (drives the entity label). Omitted
   *  for actions that need no object (e.g. login). */
  entity?: ActivityEntity
  /** Human-readable object the action touched (e.g. contract number). */
  target?: string
  createdAt: string
}

/** An activity entry enriched with the acting user's name and role — used by the
 *  cross-user monitoring page («نظارت بر کاربران»). */
export interface ActivityLogItem extends ActivityLogEntry {
  userName: string
  userRole: Role
}

/** Filter set for the cross-user activity monitor. Dates are inclusive ISO
 *  `yyyy-mm-dd` bounds matched against the entry's day. */
export interface ActivityFilters {
  /** Free-text search over the acting user's name. */
  search?: string
  /** Restrict to users of this role. */
  role?: Role
  from?: string
  to?: string
  /** Team scope: restrict to a senior advisor's team (their id + reports). */
  managerId?: string
}

/** Filter set for the user list. */
export interface UserFilters {
  search?: string
  role?: Role
  status?: UserStatus
  /** Restrict to users managed by this senior advisor (team scope). */
  managerId?: string
  page?: number
  perPage?: number
}
