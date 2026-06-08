import { PIPELINE_STAGE, ROLE } from '@/types/enums'
import type { LeadDeletion } from '@/features/leadDeletions/types/leadDeletion.types'

/** Seed deletion records. Module-level so removals performed during a dev
 *  session accumulate here (same approach as the other mocks). */
export const mockLeadDeletions: LeadDeletion[] = [
  {
    id: 'ld-6001',
    customerId: 'c-1900',
    customerName: 'رضا قاسمی',
    customerPhone: '09153334455',
    stage: PIPELINE_STAGE.VISIT,
    agentId: 'a-1',
    agentName: 'سارا کریمی',
    reason: 'مشتری بودجه کافی نداشت و از خرید منصرف شد.',
    deletedById: 'a-1',
    deletedByName: 'سارا کریمی',
    deletedByRole: ROLE.AGENT,
    deletedAt: '2026-06-01T08:30:00Z',
  },
  {
    id: 'ld-6002',
    customerId: 'c-1901',
    customerName: 'سمیرا یوسفی',
    customerPhone: '09361112299',
    stage: PIPELINE_STAGE.CONTACT_OWNER,
    agentId: 'a-2',
    agentName: 'مهدی عباسی',
    reason: 'شماره تماس تکراری بود.',
    deletedById: 'a-3',
    deletedByName: 'نگار حسینی',
    deletedByRole: ROLE.SENIOR,
    deletedAt: '2026-06-02T13:10:00Z',
  },
]
