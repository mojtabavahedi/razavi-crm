import { useAuth } from './useAuth'
import { ROLE } from '@/types/enums'

export interface DataScope {
  /** Advisor ids the current user may see. `null` = unrestricted (admin). */
  agentIds: string[] | null
  /** True when the result list is restricted to a subset of advisors. */
  isScoped: boolean
}

/** Ownership-based data scope for the current user:
 *   - admin  → all data (`agentIds === null`)
 *   - senior → own data + their team's
 *   - agent  → own data only
 *  List services intersect their results with `agentIds` when it is non-null. */
export function useDataScope(): DataScope {
  const { user } = useAuth()

  if (!user) return { agentIds: [], isScoped: true }
  if (user.role === ROLE.ADMIN) return { agentIds: null, isScoped: false }
  if (user.role === ROLE.SENIOR) {
    return {
      agentIds: [user.id, ...(user.managedAgentIds ?? [])],
      isScoped: true,
    }
  }
  // Plain agent — only their own records.
  return { agentIds: [user.id], isScoped: true }
}
