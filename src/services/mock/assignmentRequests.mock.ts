import { ROLE } from '@/types/enums'
import type { AssignmentRequest } from '@/features/properties/types/assignmentRequest.types'

/** Seed assignment-request tickets. Module-level so create/decide persist across
 *  a dev session. علی موسوی (a-4) asks his senior نگار حسینی (a-3) to allocate a
 *  file to him. */
export const mockAssignmentRequests: AssignmentRequest[] = [
  {
    id: 'ar-9001',
    propertyId: 'p-1002',
    propertyCode: 'RZ-1002',
    propertyTitle: 'ویلا دوبلکس وکیل‌آباد',
    requesterId: 'a-4',
    requesterName: 'علی موسوی',
    requesterRole: ROLE.AGENT,
    recipientId: 'a-3',
    recipientRole: ROLE.SENIOR,
    note: 'مشتری جدی برای این فایل دارم؛ لطفاً تخصیص دهید.',
    status: 'open',
    createdAt: '2026-06-03T09:15:00Z',
  },
]
