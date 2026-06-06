import { ROLE } from '@/types/enums'
import type { EditRequest } from '@/features/contracts/types/editRequest.types'

/** Seed edit-request tickets. Module-level so create/resolve persist across a
 *  dev session. سارا کریمی (a-1) asks her senior نگار حسینی (a-3) to fix a deal. */
export const mockEditRequests: EditRequest[] = [
  {
    id: 'er-8001',
    contractId: 'k-4001',
    contractNumber: '۱۴۰۵-۰۰۱',
    requesterId: 'a-1',
    requesterName: 'سارا کریمی',
    requesterRole: ROLE.AGENT,
    recipientRole: ROLE.SENIOR,
    recipientId: 'a-3',
    details: 'لطفاً مبلغ معامله اصلاح شود؛ خریدار درخواست تخفیف داشت.',
    status: 'open',
    createdAt: '2026-06-03T08:30:00Z',
  },
]
