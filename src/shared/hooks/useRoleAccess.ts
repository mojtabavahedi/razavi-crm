import { useAuth } from './useAuth'
import { ROLE_LEVEL, type Role } from '@/types/enums'

/** Role-based access helpers derived from the current user. */
export function useRoleAccess() {
  const { user, hasRole } = useAuth()

  return {
    role: user?.role ?? null,
    /** True if the user's role is at least `role` in the hierarchy. */
    hasRole,
    /** True if the user's role is exactly one of `roles`. */
    hasAnyRole: (roles: Role[]) =>
      user ? roles.includes(user.role) : false,
    level: user ? ROLE_LEVEL[user.role] : 0,
  }
}
