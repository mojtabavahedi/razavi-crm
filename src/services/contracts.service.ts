import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockContracts } from './mock/contracts.mock'
import { mockProperties } from './mock/properties.mock'
import { isSeniorAgent, mockAgents } from './mock/customers.mock'
import { toPersianDigits } from '@/shared/utils/persian'
import type { Paginated } from '@/types/api.types'
import {
  CONTRACT_STATUS,
  LISTING_STATUS,
  ROLE,
  type ContractStatus,
  type ListingStatus,
} from '@/types/enums'
import type {
  Contract,
  ContractFilters,
} from '@/features/contracts/types/contract.types'
import type { ContractPayload } from '@/features/contracts/schemas/contract.schema'

function applyFilters(items: Contract[], f: ContractFilters): Contract[] {
  return items.filter((c) => {
    // Ownership scope: a non-null agentIds restricts to those advisors' contracts.
    if (f.agentIds && !f.agentIds.includes(c.agentId)) return false
    if (f.search) {
      const q = f.search.toLowerCase()
      if (
        !c.number.toLowerCase().includes(q) &&
        !c.propertyTitle.toLowerCase().includes(q) &&
        !c.seller.name.toLowerCase().includes(q) &&
        !c.buyer.name.toLowerCase().includes(q)
      )
        return false
    }
    if (f.type && c.type !== f.type) return false
    if (f.status && c.status !== f.status) return false
    if (f.agentId && c.agentId !== f.agentId) return false
    // Role-based advisor filter: keep contracts whose owning advisor matches the
    // requested role (senior advisor vs. regular advisor).
    if (f.agentRole && isSeniorAgent(c.agentId) !== (f.agentRole === ROLE.SENIOR))
      return false
    return true
  })
}

function paginate(items: Contract[], f: ContractFilters): Paginated<Contract> {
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

/** The property (املاک) listing status that mirrors a given contract status —
 *  keeps the property bank in sync with the deal lifecycle:
 *  signed (منعقد) → sold (فروخته‌شده); draft (پیش‌نویس) → reserved (رزرو);
 *  cancelled/فسخ (or any reversal) → active (فعال) again. */
function listingStatusForContract(status: ContractStatus): ListingStatus {
  if (status === CONTRACT_STATUS.SIGNED) return LISTING_STATUS.SOLD
  if (status === CONTRACT_STATUS.DRAFT) return LISTING_STATUS.RESERVED
  return LISTING_STATUS.ACTIVE
}

/** Push a contract's lifecycle onto its linked property's listing status so the
 *  property bank, sales pipeline and contracts stay coordinated. No-op when the
 *  contract has no property yet (e.g. a freshly auto-created draft). */
function syncPropertyStatus(
  propertyId: string | undefined,
  status: ContractStatus,
): void {
  if (!propertyId) return
  const idx = mockProperties.findIndex((p) => p.id === propertyId)
  if (idx === -1) return
  mockProperties[idx] = {
    ...mockProperties[idx],
    status: listingStatusForContract(status),
  }
}

/** Resolve the denormalized labels the list/PDF render without an extra fetch. */
function withLabels(payload: ContractPayload): {
  propertyTitle: string
  propertyCode: string
  agentName: string
} {
  const property = mockProperties.find((p) => p.id === payload.propertyId)
  const agent = mockAgents.find((a) => a.id === payload.agentId)
  return {
    propertyTitle: property?.title ?? '',
    propertyCode: property?.code ?? '',
    agentName: agent?.name ?? '',
  }
}

let contractSeq = 4100
// Sequential contract numbers (شماره قرارداد) auto-assigned on create, e.g.
// ۱۴۰۵-۰۱۵. Starts after the seeded ۱۴۰۵-۰۱۴.
let numberSeq = 14
function nextContractNumber(): string {
  numberSeq += 1
  return `۱۴۰۵-${toPersianDigits(String(numberSeq).padStart(3, '0'))}`
}

export const contractsService = {
  async getAll(filters: ContractFilters = {}): Promise<Paginated<Contract>> {
    if (USE_MOCK) {
      const sorted = [...mockContracts].sort((a, b) =>
        b.signedAt.localeCompare(a.signedAt),
      )
      return mockDelay(paginate(applyFilters(sorted, filters), filters))
    }
    const { data } = await client.get<Paginated<Contract>>('/contracts', {
      params: filters,
    })
    return data
  },

  async getById(id: string): Promise<Contract> {
    if (USE_MOCK) {
      const found = mockContracts.find((c) => c.id === id)
      if (!found) throw new Error('Contract not found')
      return mockDelay(found)
    }
    const { data } = await client.get<Contract>(`/contracts/${id}`)
    return data
  },

  async create(payload: ContractPayload): Promise<Contract> {
    if (USE_MOCK) {
      contractSeq += 1
      const created: Contract = {
        id: `k-${contractSeq}`,
        number: nextContractNumber(),
        createdAt: new Date().toISOString(),
        ...payload,
        ...withLabels(payload),
      }
      mockContracts.unshift(created)
      syncPropertyStatus(created.propertyId, created.status)
      return mockDelay(created)
    }
    const { data } = await client.post<Contract>('/contracts', payload)
    return data
  },

  async update(id: string, payload: ContractPayload): Promise<Contract> {
    if (USE_MOCK) {
      const idx = mockContracts.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Contract not found')
      const updated: Contract = {
        ...mockContracts[idx],
        ...payload,
        ...withLabels(payload),
      }
      mockContracts[idx] = updated
      syncPropertyStatus(updated.propertyId, updated.status)
      return mockDelay(updated)
    }
    const { data } = await client.put<Contract>(`/contracts/${id}`, payload)
    return data
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK) {
      const idx = mockContracts.findIndex((c) => c.id === id)
      if (idx !== -1) mockContracts.splice(idx, 1)
      await mockDelay(null)
      return
    }
    await client.delete(`/contracts/${id}`)
  },

  /** Move a contract to a new lifecycle status (driven by the approval flow). */
  async setStatus(id: string, status: ContractStatus): Promise<Contract> {
    if (USE_MOCK) {
      const idx = mockContracts.findIndex((c) => c.id === id)
      if (idx === -1) throw new Error('Contract not found')
      mockContracts[idx] = { ...mockContracts[idx], status }
      syncPropertyStatus(mockContracts[idx].propertyId, status)
      return mockDelay(mockContracts[idx])
    }
    const { data } = await client.patch<Contract>(`/contracts/${id}/status`, {
      status,
    })
    return data
  },
}
