import { useQuery } from '@tanstack/react-query'
import { leadDeletionsService } from '@/services/leadDeletions.service'
import type { LeadDeletionFilters } from '../types/leadDeletion.types'

export const leadDeletionKeys = {
  all: ['leadDeletions'] as const,
  list: (filters: LeadDeletionFilters) =>
    ['leadDeletions', 'list', filters] as const,
}

/** Fetch + cache the lead-deletion audit log (scoped by the caller). */
export function useLeadDeletions(filters: LeadDeletionFilters) {
  return useQuery({
    queryKey: leadDeletionKeys.list(filters),
    queryFn: () => leadDeletionsService.getAll(filters),
    staleTime: 1000 * 60,
  })
}
