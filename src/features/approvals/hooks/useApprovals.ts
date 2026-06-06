import { useQuery } from '@tanstack/react-query'
import { approvalsService } from '@/services/approvals.service'
import { useAuth } from '@/shared/hooks/useAuth'
import type { ApprovalFilters } from '../types/approval.types'

export const approvalKeys = {
  all: ['approvals'] as const,
  list: (viewerId: string, filters: ApprovalFilters) =>
    ['approvals', 'list', viewerId, filters] as const,
}

/** Fetch + cache the approvals visible to the current user. */
export function useApprovals(filters: ApprovalFilters) {
  const { user } = useAuth()
  return useQuery({
    queryKey: approvalKeys.list(user?.id ?? '', filters),
    queryFn: () =>
      approvalsService.getAll(filters, {
        id: user?.id ?? '',
        role: user?.role ?? 'agent',
      }),
    enabled: Boolean(user),
    staleTime: 1000 * 60,
  })
}
