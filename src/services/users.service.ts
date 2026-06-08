import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockActivity, mockUsers } from './mock/users.mock'
import { mockAgents } from './mock/customers.mock'
import type { Paginated } from '@/types/api.types'
import type {
  ActivityLogEntry,
  ManagedUser,
  UserFilters,
} from '@/features/users/types/user.types'
import type { UserPayload } from '@/features/users/schemas/user.schema'

function applyFilters(items: ManagedUser[], f: UserFilters): ManagedUser[] {
  return items.filter((u) => {
    if (f.search) {
      const q = f.search.toLowerCase()
      if (
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      )
        return false
    }
    if (f.role && u.role !== f.role) return false
    if (f.status && u.status !== f.status) return false
    // Team scope: a senior only sees users they manage.
    if (f.managerId && u.managerId !== f.managerId) return false
    return true
  })
}

function paginate(items: ManagedUser[], f: UserFilters): Paginated<ManagedUser> {
  const page = f.page ?? 1
  const perPage = f.perPage ?? 12
  const start = (page - 1) * perPage
  return {
    data: items.slice(start, start + perPage),
    meta: {
      page,
      perPage,
      total: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / perPage)),
    },
  }
}

let userSeq = 6000

/** Mirror an advisor's value cap onto the org-chart agent record, which the
 *  property bank reads to limit what a regular advisor sees (single source for
 *  the demo). */
function syncAgentCap(id: string, maxFileValue?: number) {
  const agent = mockAgents.find((a) => a.id === id)
  if (agent) agent.maxFileValue = maxFileValue
}

export const usersService = {
  async getAll(filters: UserFilters = {}): Promise<Paginated<ManagedUser>> {
    if (USE_MOCK) {
      return mockDelay(paginate(applyFilters(mockUsers, filters), filters))
    }
    const { data } = await client.get<Paginated<ManagedUser>>('/users', {
      params: filters,
    })
    return data
  },

  async create(payload: UserPayload, managerId?: string): Promise<ManagedUser> {
    if (USE_MOCK) {
      userSeq += 1
      const created: ManagedUser = {
        id: `u-${userSeq}`,
        createdAt: new Date().toISOString(),
        ...payload,
        phone: payload.phone || undefined,
        managerId,
      }
      mockUsers.unshift(created)
      syncAgentCap(created.id, created.maxFileValue)
      return mockDelay(created)
    }
    const { data } = await client.post<ManagedUser>('/users', {
      ...payload,
      managerId,
    })
    return data
  },

  async update(id: string, payload: UserPayload): Promise<ManagedUser> {
    if (USE_MOCK) {
      const idx = mockUsers.findIndex((u) => u.id === id)
      if (idx === -1) throw new Error('User not found')
      const updated: ManagedUser = {
        ...mockUsers[idx],
        ...payload,
        phone: payload.phone || undefined,
      }
      mockUsers[idx] = updated
      syncAgentCap(id, updated.maxFileValue)
      return mockDelay(updated)
    }
    const { data } = await client.put<ManagedUser>(`/users/${id}`, payload)
    return data
  },

  /** Toggle the active/inactive flag (غیرفعال‌کردن مشاور). */
  async setStatus(id: string, status: ManagedUser['status']): Promise<ManagedUser> {
    if (USE_MOCK) {
      const idx = mockUsers.findIndex((u) => u.id === id)
      if (idx === -1) throw new Error('User not found')
      mockUsers[idx] = { ...mockUsers[idx], status }
      return mockDelay(mockUsers[idx])
    }
    const { data } = await client.patch<ManagedUser>(`/users/${id}/status`, {
      status,
    })
    return data
  },

  async getActivity(userId: string): Promise<ActivityLogEntry[]> {
    if (USE_MOCK) {
      const list = mockActivity
        .filter((a) => a.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(list)
    }
    const { data } = await client.get<ActivityLogEntry[]>(
      `/users/${userId}/activity`,
    )
    return data
  },
}
