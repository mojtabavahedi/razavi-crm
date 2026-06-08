import { useQuery } from '@tanstack/react-query'
import { assignmentRequestsService } from '@/services/assignmentRequests.service'
import { useAuth } from '@/shared/hooks/useAuth'
import { ROLE } from '@/types/enums'

export const assignmentRequestKeys = {
  all: ['assignmentRequests'] as const,
  list: (viewerId: string) =>
    ['assignmentRequests', 'list', viewerId] as const,
}

/** Assignment-request tickets visible to the current user (incoming for
 *  senior/admin/legal, own submissions for a regular advisor). */
export function useAssignmentRequests() {
  const { user } = useAuth()
  return useQuery({
    queryKey: assignmentRequestKeys.list(user?.id ?? ''),
    queryFn: () =>
      assignmentRequestsService.getAll({
        id: user?.id ?? '',
        role: user?.role ?? ROLE.AGENT,
      }),
    enabled: Boolean(user),
    staleTime: 1000 * 60,
  })
}
