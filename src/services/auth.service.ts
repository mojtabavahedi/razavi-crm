import client from './api.client'
import { getToken } from './token'
import { mockAgents, teamAgentIds } from './mock/customers.mock'
import { ROLE, ROLE_LEVEL, type Role } from '@/types/enums'
import type {
  LoginCredentials,
  LoginResponse,
  User,
} from '@/types/auth.types'

const USE_MOCK = import.meta.env.VITE_USE_MOCK_AUTH === 'true'

/** Mock login identities, keyed by the email's local-part, so every access
 *  level is testable without a backend. The `id` ties the user to an advisor in
 *  the org chart (`mockAgents`) so data scoping works:
 *   - admin@…   → مدیر سیستم (sees everything)
 *   - senior@…  → مشاور ارشد نگار حسینی (own data + her team a-1/a-2/a-4)
 *   - agent@…   → مشاور سارا کریمی (own data only)
 *   - agent2@…  → مشاور مهدی عباسی (own data only)
 *  Any other email falls back to admin. */
const MOCK_IDENTITIES: Record<string, { role: Role; id: string }> = {
  admin: { role: ROLE.ADMIN, id: 'u-1' },
  legal: { role: ROLE.LEGAL, id: 'u-2' },
  senior: { role: ROLE.SENIOR, id: 'a-3' },
  agent: { role: ROLE.AGENT, id: 'a-1' },
  agent2: { role: ROLE.AGENT, id: 'a-2' },
}

function resolveMockIdentity(email: string): { role: Role; id: string } {
  const localPart = email.split('@')[0]?.toLowerCase().trim() ?? ''
  return MOCK_IDENTITIES[localPart] ?? { role: ROLE.ADMIN, id: 'u-1' }
}

/** Mock token carries role + id (`mock:<role>:<id>`) so `me()` can restore the
 *  same identity and team scope after a page refresh. */
const MOCK_TOKEN_PREFIX = 'mock:'

/** Friendly display names for the non-advisor mock identities (مدیر سیستم /
 *  مشاور حقوقی) that don't live in `mockAgents`. */
const STAFF_NAMES: Record<string, string> = {
  'u-1': 'مدیر سیستم',
  'u-2': 'مشاور حقوقی',
}

function buildMockUser(role: Role, id: string, email: string): User {
  const name = mockAgents.find((a) => a.id === id)?.name ?? STAFF_NAMES[id] ?? ''
  return {
    id,
    fullName: name,
    email,
    role,
    managedAgentIds: role === ROLE.SENIOR ? teamAgentIds(id) : undefined,
  }
}

function identityFromToken(token: string | null): { role: Role; id: string } {
  if (!token || !token.startsWith(MOCK_TOKEN_PREFIX)) {
    return { role: ROLE.ADMIN, id: 'u-1' }
  }
  const [role, id] = token.slice(MOCK_TOKEN_PREFIX.length).split(':')
  if (!(role in ROLE_LEVEL)) return { role: ROLE.ADMIN, id: 'u-1' }
  return { role: role as Role, id: id || 'u-1' }
}

/** Dev-only fake login so the app is testable before the backend exists.
 *  Toggle with VITE_USE_MOCK_AUTH=true in .env. */
function mockLogin(credentials: LoginCredentials): Promise<LoginResponse> {
  const { role, id } = resolveMockIdentity(credentials.email)
  const user = buildMockUser(role, id, credentials.email)
  return new Promise((resolve) =>
    setTimeout(
      () => resolve({ user, token: `${MOCK_TOKEN_PREFIX}${role}:${id}` }),
      400,
    ),
  )
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    if (USE_MOCK) return mockLogin(credentials)
    const { data } = await client.post<LoginResponse>('/auth/login', credentials)
    return data
  },

  async me(): Promise<User> {
    if (USE_MOCK) {
      const { role, id } = identityFromToken(getToken())
      return buildMockUser(role, id, `${role}@example.local`)
    }
    const { data } = await client.get<User>('/auth/me')
    return data
  },

  async logout(): Promise<void> {
    if (USE_MOCK) return
    await client.post('/auth/logout')
  },
}
