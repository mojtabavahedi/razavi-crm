import type { Role } from './enums'

export interface User {
  id: string
  fullName: string
  email: string
  phone?: string
  avatarUrl?: string
  role: Role
  /** For a senior advisor: the ids of the agents they manage. Drives data
   *  scoping (own + team). Undefined for admin (sees all) and plain agents. */
  managedAgentIds?: string[]
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  token: string
}

export interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => void
  hasRole: (role: Role) => boolean
}
