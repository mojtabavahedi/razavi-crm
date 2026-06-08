import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from '@/app/store/authContext'
import { authService } from '@/services/auth.service'
import {
  AUTH_LOGOUT_EVENT,
  clearToken,
  getToken,
  setToken,
} from '@/services/token'
import { ACTIVITY_ACTION, ROLE_LEVEL, type Role } from '@/types/enums'
import { recordActivity } from '@/services/mock/users.mock'
import type { LoginCredentials, User } from '@/types/auth.types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setTokenState] = useState<string | null>(() => getToken())
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getToken()))

  const logout = useCallback(() => {
    clearToken()
    setTokenState(null)
    setUser(null)
  }, [])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { user: nextUser, token: nextToken } =
      await authService.login(credentials)
    setToken(nextToken)
    setTokenState(nextToken)
    setUser(nextUser)
    // Record the sign-in so a supervisor sees it in the user's activity log (#12).
    recordActivity({ userId: nextUser.id, action: ACTIVITY_ACTION.LOGIN })
  }, [])

  const hasRole = useCallback(
    (role: Role) => {
      if (!user) return false
      return ROLE_LEVEL[user.role] >= ROLE_LEVEL[role]
    },
    [user],
  )

  // Restore the session on first load if a token is present.
  useEffect(() => {
    if (!getToken()) {
      setIsLoading(false)
      return
    }
    let active = true
    authService
      .me()
      .then((me) => {
        if (active) setUser(me)
      })
      .catch(() => {
        if (active) logout()
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [logout])

  // React to forced logout from the Axios 401 interceptor.
  useEffect(() => {
    const handler = () => {
      setTokenState(null)
      setUser(null)
    }
    window.addEventListener(AUTH_LOGOUT_EVENT, handler)
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handler)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      isLoading,
      login,
      logout,
      hasRole,
    }),
    [user, token, isLoading, login, logout, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
