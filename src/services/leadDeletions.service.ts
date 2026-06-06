import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { customersService } from './customers.service'
import { mockLeadDeletions } from './mock/leadDeletions.mock'
import type { Role } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type {
  LeadDeletion,
  LeadDeletionFilters,
} from '@/features/leadDeletions/types/leadDeletion.types'

function applyFilters(
  items: LeadDeletion[],
  f: LeadDeletionFilters,
): LeadDeletion[] {
  return items.filter((d) => {
    // Ownership scope: a non-null agentIds restricts to those advisors' leads.
    if (f.agentIds && !f.agentIds.includes(d.agentId)) return false
    if (f.stage && d.stage !== f.stage) return false
    return true
  })
}

/** Who performed the removal — recorded on the audit entry. */
export interface LeadDeletionActor {
  id: string
  name: string
  role: Role
}

let deletionSeq = 6100

export const leadDeletionsService = {
  async getAll(filters: LeadDeletionFilters = {}): Promise<LeadDeletion[]> {
    if (USE_MOCK) {
      const list = [...mockLeadDeletions].sort((a, b) =>
        b.deletedAt.localeCompare(a.deletedAt),
      )
      return mockDelay(applyFilters(list, filters))
    }
    const { data } = await client.get<LeadDeletion[]>('/lead-deletions', {
      params: filters,
    })
    return data
  },

  /** Record the (mandatory) deletion reason and then remove the customer. */
  async create(
    customer: Customer,
    reason: string,
    actor: LeadDeletionActor,
  ): Promise<LeadDeletion> {
    if (USE_MOCK) {
      deletionSeq += 1
      const record: LeadDeletion = {
        id: `ld-${deletionSeq}`,
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        stage: customer.stage,
        agentId: customer.assignedAgentId,
        agentName: customer.assignedAgentName,
        reason,
        deletedById: actor.id,
        deletedByName: actor.name,
        deletedByRole: actor.role,
        deletedAt: new Date().toISOString(),
      }
      mockLeadDeletions.unshift(record)
      await customersService.remove(customer.id)
      return mockDelay(record)
    }
    const { data } = await client.post<LeadDeletion>('/lead-deletions', {
      customerId: customer.id,
      reason,
    })
    return data
  },
}
