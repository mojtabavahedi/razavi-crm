import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import {
  isSeniorAgent,
  mockAgents,
  mockCustomers,
  mockCustomerHistory,
  mockInteractions,
  mockSmsMessages,
} from './mock/customers.mock'
import type { Paginated } from '@/types/api.types'
import { ROLE, type PipelineStage } from '@/types/enums'
import type {
  Agent,
  Customer,
  CustomerFilters,
  CustomerHistory,
  Interaction,
  SmsMessage,
} from '@/features/customers/types/customer.types'
import { toLatinDigits } from '@/shared/utils/persian'
import type {
  CustomerPayload,
} from '@/features/customers/schemas/customer.schema'
import type { InteractionPayload } from '@/features/customers/schemas/interaction.schema'

function applyFilters(items: Customer[], f: CustomerFilters): Customer[] {
  return items.filter((c) => {
    // Ownership scope: a non-null agentIds restricts to those advisors' customers.
    if (f.agentIds && !f.agentIds.includes(c.assignedAgentId)) return false
    if (f.search) {
      const q = f.search.toLowerCase()
      if (
        !c.fullName.toLowerCase().includes(q) &&
        !c.phone.includes(q) &&
        !(c.email ?? '').toLowerCase().includes(q)
      )
        return false
    }
    if (f.stage && c.stage !== f.stage) return false
    if (f.source && c.source !== f.source) return false
    if (f.agentId && c.assignedAgentId !== f.agentId) return false
    // Role-based advisor filter: keep customers whose owning advisor matches the
    // requested role (senior advisor vs. regular advisor).
    if (
      f.agentRole &&
      isSeniorAgent(c.assignedAgentId) !== (f.agentRole === ROLE.SENIOR)
    )
      return false
    return true
  })
}

function paginate(items: Customer[], f: CustomerFilters): Paginated<Customer> {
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

let custSeq = 3000
let intSeq = 5000

export const customersService = {
  async getAll(filters: CustomerFilters = {}): Promise<Paginated<Customer>> {
    if (USE_MOCK) {
      const filtered = applyFilters(mockCustomers, filters)
      return mockDelay(paginate(filtered, filters))
    }
    const { data } = await client.get<Paginated<Customer>>('/customers', {
      params: filters,
    })
    return data
  },

  async getById(id: string): Promise<Customer> {
    if (USE_MOCK) {
      const found = mockCustomers.find((c) => c.id === id)
      if (!found) throw new Error('Customer not found')
      return mockDelay(found)
    }
    const { data } = await client.get<Customer>(`/customers/${id}`)
    return data
  },

  async create(payload: CustomerPayload): Promise<Customer> {
    if (USE_MOCK) {
      custSeq += 1
      const agent = mockAgents.find((a) => a.id === payload.assignedAgentId)
      const created: Customer = {
        id: `c-${custSeq}`,
        createdAt: new Date().toISOString(),
        ...payload,
        // Unassigned (admin/legal-created) customers carry an empty owner until
        // a manager allocates them later.
        assignedAgentId: payload.assignedAgentId ?? '',
        assignedAgentName: agent?.name ?? '',
        email: payload.email || undefined,
      }
      mockCustomers.unshift(created)
      return mockDelay(created)
    }
    const { data } = await client.post<Customer>('/customers', payload)
    return data
  },

  async update(id: string, payload: CustomerPayload): Promise<Customer> {
    if (USE_MOCK) {
      const idx = mockCustomers.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Customer not found')
      const agent = mockAgents.find((a) => a.id === payload.assignedAgentId)
      const updated: Customer = {
        ...mockCustomers[idx],
        ...payload,
        assignedAgentId:
          payload.assignedAgentId ?? mockCustomers[idx].assignedAgentId,
        assignedAgentName: agent?.name ?? mockCustomers[idx].assignedAgentName,
        email: payload.email || undefined,
      }
      mockCustomers[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.put<Customer>(`/customers/${id}`, payload)
    return data
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      const idx = mockCustomers.findIndex((c) => c.id === id)
      if (idx !== -1) mockCustomers.splice(idx, 1)
      await mockDelay(null)
      return
    }
    await client.delete(`/customers/${id}`)
  },

  /** Link a property file to a customer in the «فایل مناسب» stage. `pending` is
   *  true when the file was only requested (تیکت) and not yet allocated. */
  async setMatchedProperty(
    id: string,
    propertyId: string | undefined,
    pending: boolean,
  ): Promise<Customer> {
    if (USE_MOCK) {
      const idx = mockCustomers.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Customer not found')
      mockCustomers[idx] = {
        ...mockCustomers[idx],
        matchedPropertyId: propertyId,
        matchedPending: pending,
      }
      return mockDelay(mockCustomers[idx])
    }
    const { data } = await client.patch<Customer>(`/customers/${id}/match`, {
      propertyId,
      pending,
    })
    return data
  },

  /** Clear the pending flag once the matched file's assignment is approved. */
  async clearMatchedPending(propertyId: string, agentId: string): Promise<void> {
    if (USE_MOCK) {
      for (const c of mockCustomers) {
        if (
          c.matchedPropertyId === propertyId &&
          c.assignedAgentId === agentId &&
          c.matchedPending
        ) {
          c.matchedPending = false
        }
      }
      await mockDelay(null)
      return
    }
    await client.post(`/customers/match/approve`, { propertyId, agentId })
  },

  /** Set a manual follow-up priority a supervisor assigns to a customer (#13).
   *  Passing undefined clears it. */
  async setFollowupPriority(
    id: string,
    priority: Customer['followupPriority'],
  ): Promise<Customer> {
    if (USE_MOCK) {
      const idx = mockCustomers.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Customer not found')
      mockCustomers[idx] = { ...mockCustomers[idx], followupPriority: priority }
      return mockDelay(mockCustomers[idx])
    }
    const { data } = await client.patch<Customer>(
      `/customers/${id}/priority`,
      { priority },
    )
    return data
  },

  /** Move a customer to a new pipeline stage (Kanban drag & drop). */
  async updateStage(id: string, stage: PipelineStage): Promise<Customer> {
    if (USE_MOCK) {
      const idx = mockCustomers.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Customer not found')
      mockCustomers[idx] = { ...mockCustomers[idx], stage }
      return mockDelay(mockCustomers[idx])
    }
    const { data } = await client.patch<Customer>(`/customers/${id}/stage`, {
      stage,
    })
    return data
  },

  /** Look up a returning customer's history by phone (مشتری قدیمی). Returns null
   *  when no prior record exists, so the form knows the customer is new. */
  async lookupHistory(phone: string): Promise<CustomerHistory | null> {
    const normalized = toLatinDigits(phone).trim()
    if (USE_MOCK) {
      const found =
        mockCustomerHistory.find(
          (h) => toLatinDigits(h.phone).trim() === normalized,
        ) ?? null
      return mockDelay(found)
    }
    const { data } = await client.get<CustomerHistory | null>(
      `/customers/history`,
      { params: { phone: normalized } },
    )
    return data
  },

  async getAgents(): Promise<Agent[]> {
    if (USE_MOCK) return mockDelay(mockAgents)
    const { data } = await client.get<Agent[]>('/agents')
    return data
  },

  async getInteractions(customerId: string): Promise<Interaction[]> {
    if (USE_MOCK) {
      const list = mockInteractions
        .filter((i) => i.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(list)
    }
    const { data } = await client.get<Interaction[]>(
      `/customers/${customerId}/interactions`,
    )
    return data
  },

  async addInteraction(
    customerId: string,
    payload: InteractionPayload & { agentName: string; propertyTitle?: string },
  ): Promise<Interaction> {
    if (USE_MOCK) {
      intSeq += 1
      const created: Interaction = {
        id: `i-${intSeq}`,
        customerId,
        type: payload.type,
        body: payload.body,
        agentName: payload.agentName,
        propertyId: payload.propertyId || undefined,
        propertyTitle: payload.propertyTitle,
        createdAt: new Date().toISOString(),
      }
      mockInteractions.unshift(created)
      // Logging a touch-point bumps the customer's last-contact timestamp.
      const cust = mockCustomers.find((c) => c.id === customerId)
      if (cust) cust.lastContactAt = created.createdAt
      return mockDelay(created)
    }
    const { data } = await client.post<Interaction>(
      `/customers/${customerId}/interactions`,
      payload,
    )
    return data
  },

  async getSmsMessages(customerId: string): Promise<SmsMessage[]> {
    if (USE_MOCK) {
      const list = mockSmsMessages
        .filter((s) => s.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(list)
    }
    const { data } = await client.get<SmsMessage[]>(
      `/customers/${customerId}/sms`,
    )
    return data
  },
}
