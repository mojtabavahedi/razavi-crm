import { useQuery } from '@tanstack/react-query'
import { editRequestsService } from '@/services/editRequests.service'
import { useAuth } from '@/shared/hooks/useAuth'

export const editRequestKeys = {
  all: ['editRequests'] as const,
  list: (viewerId: string) => ['editRequests', 'list', viewerId] as const,
}

/** Edit-request tickets visible to the current user (incoming for senior/admin,
 *  own submissions for an agent). */
export function useEditRequests() {
  const { user } = useAuth()
  return useQuery({
    queryKey: editRequestKeys.list(user?.id ?? ''),
    queryFn: () =>
      editRequestsService.getAll({
        id: user?.id ?? '',
        role: user?.role ?? 'agent',
      }),
    enabled: Boolean(user),
    staleTime: 1000 * 60,
  })
}
