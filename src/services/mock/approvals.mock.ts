import {
  APPROVAL_STATUS,
  PROPERTY_TYPE,
  ROLE,
  TRANSACTION_TYPE,
} from '@/types/enums'
import type { ContractApproval } from '@/features/approvals/types/approval.types'

/** Seed approval requests. Module-level so create/decide persist across a dev
 *  session (same approach as the other mocks). Mirrors the org chart: نگار
 *  حسینی (a-3, senior) manages a-1/a-2/a-4. */
export const mockApprovals: ContractApproval[] = [
  {
    id: 'ap-7001',
    contractId: 'k-4005',
    customerId: 'c-2004',
    customerName: 'زهرا کاظمی',
    customerPhone: '09154445566',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.COMMERCIAL,
      regions: ['سجاد'],
      budgetMin: 12_000_000_000,
      budgetMax: 18_000_000_000,
    },
    agentId: 'a-2',
    agentName: 'مهدی عباسی',
    seniorId: 'a-3',
    seniorName: 'نگار حسینی',
    status: APPROVAL_STATUS.PENDING_SENIOR,
    initiatorRole: ROLE.AGENT,
    history: [
      {
        id: 'ev-1',
        actorRole: ROLE.AGENT,
        actorName: 'مهدی عباسی',
        action: 'created',
        at: '2026-06-02T09:10:00Z',
      },
    ],
    createdAt: '2026-06-02T09:10:00Z',
  },
  {
    id: 'ap-7002',
    contractId: 'k-4004',
    customerId: 'c-2006',
    customerName: 'مریم نوری',
    customerPhone: '09158889900',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['قاسم‌آباد', 'فردوسی'],
      minRooms: 2,
      minArea: 80,
      maxArea: 120,
      budgetMin: 3_500_000_000,
      budgetMax: 6_000_000_000,
    },
    agentId: 'a-3',
    agentName: 'نگار حسینی',
    seniorId: 'a-3',
    seniorName: 'نگار حسینی',
    status: APPROVAL_STATUS.PENDING_ADMIN,
    initiatorRole: ROLE.SENIOR,
    history: [
      {
        id: 'ev-2',
        actorRole: ROLE.SENIOR,
        actorName: 'نگار حسینی',
        action: 'created',
        at: '2026-06-01T14:00:00Z',
      },
    ],
    createdAt: '2026-06-01T14:00:00Z',
  },
]
