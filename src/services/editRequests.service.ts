import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockEditRequests } from './mock/editRequests.mock'
import { managerOf } from './mock/customers.mock'
import { ROLE, type Role } from '@/types/enums'
import type { Contract } from '@/features/contracts/types/contract.types'
import type { EditRequest } from '@/features/contracts/types/editRequest.types'

export interface EditRequestViewer {
  id: string
  role: Role
}

/** Who sees a ticket: admin (all admin-addressed), senior (addressed to them),
 *  requester (their own submissions). */
function visibleTo(req: EditRequest, viewer: EditRequestViewer): boolean {
  if (viewer.role === ROLE.ADMIN) return req.recipientRole === ROLE.ADMIN
  if (viewer.role === ROLE.SENIOR) return req.recipientId === viewer.id
  return req.requesterId === viewer.id
}

let reqSeq = 8100

export interface CreateEditRequestInput {
  contract: Contract
  requester: EditRequestViewer & { name: string }
  details: string
}

export const editRequestsService = {
  async getAll(viewer: EditRequestViewer): Promise<EditRequest[]> {
    if (USE_MOCK) {
      const list = mockEditRequests
        .filter((r) => visibleTo(r, viewer))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(list)
    }
    const { data } = await client.get<EditRequest[]>('/edit-requests')
    return data
  },

  async create(input: CreateEditRequestInput): Promise<EditRequest> {
    if (USE_MOCK) {
      reqSeq += 1
      // A senior's own deal escalates to the admin; an agent's goes to their
      // managing senior.
      const toAdmin = input.requester.role === ROLE.SENIOR
      const created: EditRequest = {
        id: `er-${reqSeq}`,
        contractId: input.contract.id,
        contractNumber: input.contract.number,
        requesterId: input.requester.id,
        requesterName: input.requester.name,
        requesterRole: input.requester.role,
        recipientRole: toAdmin ? ROLE.ADMIN : ROLE.SENIOR,
        recipientId: toAdmin ? undefined : managerOf(input.contract.agentId),
        details: input.details,
        status: 'open',
        createdAt: new Date().toISOString(),
      }
      mockEditRequests.unshift(created)
      return mockDelay(created)
    }
    const { data } = await client.post<EditRequest>('/edit-requests', {
      contractId: input.contract.id,
      details: input.details,
    })
    return data
  },

  async resolve(id: string): Promise<EditRequest> {
    if (USE_MOCK) {
      const idx = mockEditRequests.findIndex((r) => r.id === id)
      if (idx === -1) throw new Error('Edit request not found')
      mockEditRequests[idx] = { ...mockEditRequests[idx], status: 'resolved' }
      return mockDelay(mockEditRequests[idx])
    }
    const { data } = await client.patch<EditRequest>(`/edit-requests/${id}`, {
      status: 'resolved',
    })
    return data
  },
}
