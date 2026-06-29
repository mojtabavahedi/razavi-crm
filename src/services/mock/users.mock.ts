import {
  ACTIVITY_ACTION,
  ROLE,
  USER_STATUS,
  type ActivityAction,
} from '@/types/enums'
import type {
  ActivityEntity,
  ActivityLogEntry,
  ManagedUser,
} from '@/features/users/types/user.types'

/** Seed users. Module-level so create/update/deactivate persist across a dev
 *  session (same approach as the other mocks). Org chart: نگار حسینی (a-3,
 *  senior) manages سارا/مهدی/علی (a-1/a-2/a-4). */
export const mockUsers: ManagedUser[] = [
  {
    id: 'u-1',
    fullName: 'علی احمدی',
    email: 'admin@example.local',
    phone: '09120000001',
    role: ROLE.ADMIN,
    status: USER_STATUS.ACTIVE,
    createdAt: '2026-01-10T08:00:00Z',
    lastActiveAt: '2026-06-03T07:30:00Z',
  },
  {
    id: 'u-2',
    fullName: 'حمید دادگر',
    email: 'legal@example.local',
    phone: '09120000002',
    role: ROLE.LEGAL,
    status: USER_STATUS.ACTIVE,
    createdAt: '2026-01-12T08:00:00Z',
    lastActiveAt: '2026-06-02T15:10:00Z',
  },
  {
    id: 'a-3',
    fullName: 'نگار حسینی',
    email: 'negar@example.local',
    phone: '09120000003',
    role: ROLE.SENIOR,
    status: USER_STATUS.ACTIVE,
    createdAt: '2026-02-15T08:00:00Z',
    lastActiveAt: '2026-06-01T11:45:00Z',
  },
  {
    id: 'a-1',
    fullName: 'سارا کریمی',
    email: 'sara@example.local',
    phone: '09120000004',
    role: ROLE.AGENT,
    status: USER_STATUS.ACTIVE,
    managerId: 'a-3',
    maxFileValue: 15_000_000_000,
    createdAt: '2026-03-05T08:00:00Z',
    lastActiveAt: '2026-06-03T06:50:00Z',
  },
  {
    id: 'a-2',
    fullName: 'مهدی عباسی',
    email: 'mehdi@example.local',
    phone: '09120000005',
    role: ROLE.AGENT,
    status: USER_STATUS.INACTIVE,
    managerId: 'a-3',
    createdAt: '2026-03-20T08:00:00Z',
    lastActiveAt: '2026-05-12T09:00:00Z',
  },
  {
    id: 'a-4',
    fullName: 'علی موسوی',
    email: 'mousavi@example.local',
    phone: '09120000006',
    role: ROLE.AGENT,
    status: USER_STATUS.ACTIVE,
    managerId: 'a-3',
    createdAt: '2026-03-25T08:00:00Z',
    lastActiveAt: '2026-06-02T10:20:00Z',
  },
]

let activitySeq = 7000

/** Record a precise-to-the-second activity entry (#12). No-op outside the mock
 *  layer is irrelevant — this only feeds the in-memory log shown in «کاربران». */
export function recordActivity(entry: {
  userId: string
  action: ActivityAction
  entity?: ActivityEntity
  target?: string
}) {
  if (!entry.userId) return
  activitySeq += 1
  mockActivity.unshift({
    id: `l-${activitySeq}`,
    createdAt: new Date().toISOString(),
    ...entry,
  })
}

/** Activity log entries keyed by user id. */
export const mockActivity: ActivityLogEntry[] = [
  {
    id: 'l-1',
    userId: 'a-1',
    action: ACTIVITY_ACTION.LOGIN,
    createdAt: '2026-06-03T06:50:00Z',
  },
  {
    id: 'l-2',
    userId: 'a-1',
    action: ACTIVITY_ACTION.CONTRACT,
    target: '۱۴۰۵-۰۰۱',
    createdAt: '2026-05-28T10:05:00Z',
  },
  {
    id: 'l-3',
    userId: 'a-1',
    action: ACTIVITY_ACTION.UPDATE,
    entity: 'customer',
    target: 'محمد رضایی',
    createdAt: '2026-05-30T12:01:00Z',
  },
  {
    id: 'l-4',
    userId: 'a-2',
    action: ACTIVITY_ACTION.CONTRACT,
    target: '۱۴۰۵-۰۰۲',
    createdAt: '2026-05-30T12:35:00Z',
  },
  {
    id: 'l-5',
    userId: 'u-2',
    action: ACTIVITY_ACTION.LOGIN,
    createdAt: '2026-06-02T15:10:00Z',
  },
  {
    id: 'l-6',
    userId: 'a-3',
    action: ACTIVITY_ACTION.CREATE,
    entity: 'property',
    target: 'آپارتمان ۱۵۰ متری بلوار فردوسی',
    createdAt: '2026-06-02T14:55:00Z',
  },
  {
    id: 'l-7',
    userId: 'a-1',
    action: ACTIVITY_ACTION.CREATE,
    entity: 'customer',
    target: 'فاطمه احمدی',
    createdAt: '2026-06-01T09:20:00Z',
  },
  {
    id: 'l-8',
    userId: 'a-3',
    action: ACTIVITY_ACTION.DELETE,
    entity: 'property',
    target: 'مغازه ۴۰ متری بازار رضا',
    createdAt: '2026-05-29T16:40:00Z',
  },
]
