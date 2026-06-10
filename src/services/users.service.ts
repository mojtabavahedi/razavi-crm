import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockActivity, mockUsers } from './mock/users.mock'
import { mockAgents } from './mock/customers.mock'
import { ROLE, type Role } from '@/types/enums'
import type { Paginated } from '@/types/api.types'
import type {
  ActivityFilters,
  ActivityLogEntry,
  ActivityLogItem,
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

  /** Cross-user activity feed for the monitoring page («نظارت بر کاربران»):
   *  every action by every user (within scope), enriched with the actor's name
   *  and role, newest first. Supports name search, role, date-range and team
   *  scope filters. */
  async getAllActivity(
    filters: ActivityFilters = {},
  ): Promise<ActivityLogItem[]> {
    if (USE_MOCK) {
      // Team scope: a senior sees their own + their reports' activity.
      const allowed = filters.managerId
        ? new Set(
            mockUsers
              .filter(
                (u) =>
                  u.id === filters.managerId ||
                  u.managerId === filters.managerId,
              )
              .map((u) => u.id),
          )
        : null

      const nameRole = (userId: string): { name: string; role: Role } => {
        const u = mockUsers.find((m) => m.id === userId)
        if (u) return { name: u.fullName, role: u.role }
        const a = mockAgents.find((m) => m.id === userId)
        return { name: a?.name ?? userId, role: ROLE.AGENT }
      }

      const q = filters.search?.toLowerCase()
      const items: ActivityLogItem[] = mockActivity
        .filter((e) => !allowed || allowed.has(e.userId))
        .map((e) => {
          const nr = nameRole(e.userId)
          return { ...e, userName: nr.name, userRole: nr.role }
        })
        .filter((e) => {
          if (filters.role && e.userRole !== filters.role) return false
          if (q && !e.userName.toLowerCase().includes(q)) return false
          const day = e.createdAt.slice(0, 10)
          if (filters.from && day < filters.from) return false
          if (filters.to && day > filters.to) return false
          return true
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(items)
    }
    const { data } = await client.get<ActivityLogItem[]>('/users/activity', {
      params: filters,
    })
    return data
  },
}
