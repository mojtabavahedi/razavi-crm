import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { propertiesService } from './properties.service'
import { customersService } from './customers.service'
import { mockAssignmentRequests } from './mock/assignmentRequests.mock'
import { managerOf } from './mock/customers.mock'
import { ROLE, isFullAccessRole, type Role } from '@/types/enums'
import type { Property } from '@/features/properties/types/property.types'
import type { AssignmentRequest } from '@/features/properties/types/assignmentRequest.types'

export interface AssignmentRequestViewer {
  id: string
  role: Role
}

/** Who sees a ticket: admin/legal (all), senior (addressed to them),
 *  requester (their own submissions). */
function visibleTo(
  req: AssignmentRequest,
  viewer: AssignmentRequestViewer,
): boolean {
  if (isFullAccessRole(viewer.role)) return true
  if (viewer.role === ROLE.SENIOR) return req.recipientId === viewer.id
  return req.requesterId === viewer.id
}

/** True when `viewer` is the one whose decision the ticket is waiting on. */
export function canDecideAssignment(
  req: AssignmentRequest,
  viewer: AssignmentRequestViewer | null | undefined,
): boolean {
  if (!viewer || req.status !== 'open') return false
  if (isFullAccessRole(viewer.role)) return true
  return viewer.role === ROLE.SENIOR && req.recipientId === viewer.id
}

let reqSeq = 9100

export interface CreateAssignmentRequestInput {
  property: Property
  requester: AssignmentRequestViewer & { name: string }
  note?: string
}

export const assignmentRequestsService = {
  async getAll(viewer: AssignmentRequestViewer): Promise<AssignmentRequest[]> {
    if (USE_MOCK) {
      const list = mockAssignmentRequests
        .filter((r) => visibleTo(r, viewer))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(list)
    }
    const { data } = await client.get<AssignmentRequest[]>('/assignment-requests')
    return data
  },

  async create(input: CreateAssignmentRequestInput): Promise<AssignmentRequest> {
    if (USE_MOCK) {
      reqSeq += 1
      const seniorId = managerOf(input.requester.id)
      const created: AssignmentRequest = {
        id: `ar-${reqSeq}`,
        propertyId: input.property.id,
        propertyCode: input.property.code,
        propertyTitle: input.property.title,
        requesterId: input.requester.id,
        requesterName: input.requester.name,
        requesterRole: input.requester.role,
        recipientId: seniorId,
        recipientRole: seniorId ? ROLE.SENIOR : ROLE.ADMIN,
        note: input.note,
        status: 'open',
        createdAt: new Date().toISOString(),
      }
      mockAssignmentRequests.unshift(created)
      return mockDelay(created)
    }
    const { data } = await client.post<AssignmentRequest>(
      '/assignment-requests',
      { propertyId: input.property.id, note: input.note },
    )
    return data
  },

  /** Approve (allocate the file to the requester) or reject the ticket. */
  async decide(
    id: string,
    action: 'approve' | 'reject',
  ): Promise<AssignmentRequest> {
    if (USE_MOCK) {
      const idx = mockAssignmentRequests.findIndex((r) => r.id === id)
      if (idx === -1) throw new Error('Assignment request not found')
      const req = mockAssignmentRequests[idx]
      if (action === 'approve') {
        await propertiesService.addAssignee(req.propertyId, req.requesterId)
        // A customer parked on this file in «فایل مناسب» can now advance.
        await customersService.clearMatchedPending(
          req.propertyId,
          req.requesterId,
        )
      }
      const updated: AssignmentRequest = {
        ...req,
        status: action === 'approve' ? 'approved' : 'rejected',
      }
      mockAssignmentRequests[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.patch<AssignmentRequest>(
      `/assignment-requests/${id}`,
      { action },
    )
    return data
  },
}
