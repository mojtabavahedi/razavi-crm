import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockProperties } from './mock/properties.mock'
import type { Paginated } from '@/types/api.types'
import type {
  Property,
  PropertyAssignment,
  PropertyFilters,
} from '@/features/properties/types/property.types'
import type { PropertyPayload } from '@/features/properties/schemas/property.schema'

function applyFilters(items: Property[], f: PropertyFilters): Property[] {
  return items.filter((p) => {
    // Ownership scope: a non-null agentIds restricts to files owned by — or
    // allocated to — one of those advisors. Files shared with "all" are visible
    // to everyone in scope.
    if (f.agentIds) {
      const owners = new Set<string>()
      if (p.agentId) owners.add(p.agentId)
      for (const id of p.assignedAgentIds ?? []) owners.add(id)
      const visible = p.assignedToAll || f.agentIds.some((id) => owners.has(id))
      if (!visible) return false
    }
    // Value cap (سقف ارزش فایل): a plain advisor only sees files at/below it.
    if (f.maxValue != null) {
      const value = p.price || (p.deposit ?? 0) + (p.rent ?? 0)
      if (value > f.maxValue) return false
    }
    if (f.search) {
      const q = f.search.toLowerCase()
      if (
        !p.title.toLowerCase().includes(q) &&
        !p.code.toLowerCase().includes(q)
      )
        return false
    }
    // Sale price filters only apply to listings that have a sale price; rent
    // listings (price 0 / undefined) are left untouched.
    if (f.minPrice != null && p.price && p.price < f.minPrice) return false
    if (f.maxPrice != null && p.price && p.price > f.maxPrice) return false
    // Combined amount ("all" mode): a listing's main amount is its sale price,
    // or its monthly rent for rent listings.
    const amount = p.price || p.rent
    if (f.minAmount != null && amount && amount < f.minAmount) return false
    if (f.maxAmount != null && amount && amount > f.maxAmount) return false
    if (f.minDeposit != null && p.deposit && p.deposit < f.minDeposit)
      return false
    if (f.maxDeposit != null && p.deposit && p.deposit > f.maxDeposit)
      return false
    if (f.minRent != null && p.rent && p.rent < f.minRent) return false
    if (f.maxRent != null && p.rent && p.rent > f.maxRent) return false
    if (f.minArea != null && p.area < f.minArea) return false
    if (f.maxArea != null && p.area > f.maxArea) return false
    if (f.region && p.region !== f.region) return false
    if (f.propertyType && p.propertyType !== f.propertyType) return false
    if (f.documentStatus && p.documentStatus !== f.documentStatus) return false
    if (f.transactionType && p.transactionType !== f.transactionType)
      return false
    return true
  })
}

function paginate(items: Property[], f: PropertyFilters): Paginated<Property> {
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

let seq = 9000

export const propertiesService = {
  async getAll(filters: PropertyFilters = {}): Promise<Paginated<Property>> {
    if (USE_MOCK) {
      const filtered = applyFilters(mockProperties, filters)
      return mockDelay(paginate(filtered, filters))
    }
    const { data } = await client.get<Paginated<Property>>('/properties', {
      params: filters,
    })
    return data
  },

  async getById(id: string): Promise<Property> {
    if (USE_MOCK) {
      const found = mockProperties.find((p) => p.id === id)
      if (!found) throw new Error('Property not found')
      return mockDelay(found)
    }
    const { data } = await client.get<Property>(`/properties/${id}`)
    return data
  },

  async create(payload: PropertyPayload, ownerId?: string): Promise<Property> {
    if (USE_MOCK) {
      seq += 1
      const created: Property = {
        id: `p-${seq}`,
        code: `RZ-${seq}`,
        createdAt: new Date().toISOString(),
        agentId: ownerId,
        ...payload,
      }
      mockProperties.unshift(created)
      return mockDelay(created)
    }
    const { data } = await client.post<Property>('/properties', payload)
    return data
  },

  async update(id: string, payload: PropertyPayload): Promise<Property> {
    if (USE_MOCK) {
      const idx = mockProperties.findIndex((p) => p.id === id)
      if (idx === -1) throw new Error('Property not found')
      const updated: Property = {
        ...mockProperties[idx],
        ...payload,
      }
      mockProperties[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.put<Property>(`/properties/${id}`, payload)
    return data
  },

  /** Allocate a file (تخصیص فایل) to one or more advisors, or to everyone
   *  (`all`). Sets the owning advisor(s) so the file enters their ownership
   *  scope. Used by the system manager (to any advisor) and senior advisors
   *  (to their team). */
  async assign(id: string, input: PropertyAssignment): Promise<Property> {
    if (USE_MOCK) {
      const idx = mockProperties.findIndex((p) => p.id === id)
      if (idx === -1) throw new Error('Property not found')
      const updated: Property = input.all
        ? { ...mockProperties[idx], assignedToAll: true }
        : {
            ...mockProperties[idx],
            assignedToAll: false,
            assignedAgentIds: input.agentIds,
            // Keep a primary owner so single-owner displays still work.
            agentId: input.agentIds[0],
          }
      mockProperties[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.patch<Property>(
      `/properties/${id}/assign`,
      input,
    )
    return data
  },

  /** Add a single advisor to a file's allocations without dropping the existing
   *  ones (used when a senior approves an advisor's assignment request). */
  async addAssignee(id: string, agentId: string): Promise<Property> {
    if (USE_MOCK) {
      const idx = mockProperties.findIndex((p) => p.id === id)
      if (idx === -1) throw new Error('Property not found')
      const current = mockProperties[idx]
      const next = new Set(current.assignedAgentIds ?? [])
      next.add(agentId)
      const updated: Property = {
        ...current,
        assignedToAll: false,
        assignedAgentIds: [...next],
        agentId: current.agentId ?? agentId,
      }
      mockProperties[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.patch<Property>(
      `/properties/${id}/assignee`,
      { agentId },
    )
    return data
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      const idx = mockProperties.findIndex((p) => p.id === id)
      if (idx !== -1) mockProperties.splice(idx, 1)
      await mockDelay(null)
      return
    }
    await client.delete(`/properties/${id}`)
  },
}
