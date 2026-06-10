import { useQuery } from '@tanstack/react-query'
import { usersService } from '@/services/users.service'
import type { ActivityFilters, UserFilters } from '../types/user.types'

export const userKeys = {
  all: ['users'] as const,
  list: (filters: UserFilters) => ['users', 'list', filters] as const,
  activity: (id: string) => ['users', id, 'activity'] as const,
  activityFeed: (filters: ActivityFilters) =>
    ['users', 'activity-feed', filters] as const,
}

/** Fetch + cache the filtered user list. */
export function useUsers(filters: UserFilters) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => usersService.getAll(filters),
    staleTime: 1000 * 60 * 5,
  })
}

/** Fetch a user's activity log (enabled only when a user is selected). */
export function useUserActivity(userId: string | undefined) {
  return useQuery({
    queryKey: userKeys.activity(userId ?? ''),
    queryFn: () => usersService.getActivity(userId as string),
    enabled: Boolean(userId),
  })
}

/** Cross-user activity feed for the monitoring page. Kept fresh (no stale time)
 *  so newly recorded actions show up when the page is revisited. */
export function useAllActivity(filters: ActivityFilters) {
  return useQuery({
    queryKey: userKeys.activityFeed(filters),
    queryFn: () => usersService.getAllActivity(filters),
    staleTime: 0,
  })
}
