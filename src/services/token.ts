const TOKEN_KEY = 'razavi_crm_token'

/** Token persistence + a logout signal the Axios layer can fire without
 *  importing React. AuthProvider listens for `AUTH_LOGOUT_EVENT`. */

export const AUTH_LOGOUT_EVENT = 'auth:logout'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

/** Fire a global logout (used by the 401 interceptor). */
export function emitLogout(): void {
  clearToken()
  window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
}
