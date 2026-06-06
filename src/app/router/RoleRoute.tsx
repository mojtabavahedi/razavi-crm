import { Navigate, Outlet } from 'react-router-dom'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import type { Role } from '@/types/enums'

interface RoleRouteProps {
  /** Minimum role required (hierarchy-based). */
  minRole?: Role
  /** Exact set of allowed roles (takes precedence over minRole). */
  allow?: Role[]
}

/** Gate for role-restricted areas. Redirects to /403 when the role is too low. */
export function RoleRoute({ minRole, allow }: RoleRouteProps) {
  const { hasRole, hasAnyRole } = useRoleAccess()

  const permitted = allow
    ? hasAnyRole(allow)
    : minRole
      ? hasRole(minRole)
      : true

  if (!permitted) {
    return <Navigate to="/403" replace />
  }

  return <Outlet />
}
