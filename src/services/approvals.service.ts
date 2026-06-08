import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { contractsService } from './contracts.service'
import { mockApprovals } from './mock/approvals.mock'
import { mockAgents, managerOf } from './mock/customers.mock'
import {
  APPROVAL_STATUS,
  CONTRACT_STATUS,
  ROLE,
  isFullAccessRole,
  type Role,
} from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type {
  ApprovalEvent,
  ApprovalFilters,
  ContractApproval,
} from '@/features/approvals/types/approval.types'

/** The current viewer — drives which approvals are visible. */
export interface ApprovalViewer {
  id: string
  role: Role
}

/** True when `viewer` is the one whose decision the approval is waiting on. */
export function canDecide(
  approval: ContractApproval,
  viewer: ApprovalViewer | null | undefined,
): boolean {
  if (!viewer) return false
  if (
    approval.status === APPROVAL_STATUS.PENDING_SENIOR &&
    viewer.role === ROLE.SENIOR
  ) {
    return approval.seniorId === viewer.id
  }
  if (
    approval.status === APPROVAL_STATUS.PENDING_ADMIN &&
    isFullAccessRole(viewer.role)
  ) {
    return true
  }
  return false
}

/** Visible to: admin/legal (all), senior (their team + own submissions),
 *  agent (own). */
function visibleTo(approval: ContractApproval, viewer: ApprovalViewer): boolean {
  if (isFullAccessRole(viewer.role)) return true
  if (viewer.role === ROLE.SENIOR) {
    return approval.seniorId === viewer.id || approval.agentId === viewer.id
  }
  return approval.agentId === viewer.id
}

function applyFilters(
  items: ContractApproval[],
  f: ApprovalFilters,
): ContractApproval[] {
  return items.filter((a) => {
    if (f.status && a.status !== f.status) return false
    if (f.search) {
      const q = f.search.toLowerCase()
      if (
        !a.customerName.toLowerCase().includes(q) &&
        !a.agentName.toLowerCase().includes(q)
      )
        return false
    }
    return true
  })
}

/** Initial status for a new request given who moved the deal into contract. */
function initialStatus(initiatorRole: Role, seniorId?: string) {
  if (isFullAccessRole(initiatorRole)) return APPROVAL_STATUS.APPROVED
  if (initiatorRole === ROLE.SENIOR) return APPROVAL_STATUS.PENDING_ADMIN
  // Regular agent → senior first (or straight to admin if they have no senior).
  return seniorId ? APPROVAL_STATUS.PENDING_SENIOR : APPROVAL_STATUS.PENDING_ADMIN
}

let approvalSeq = 7100
let eventSeq = 9100

export interface CreateApprovalInput {
  /** The draft contract just created by the contract form for this deal. */
  contractId: string
  customer: Customer
  initiatorRole: Role
  actorName: string
}

export const approvalsService = {
  async getAll(
    filters: ApprovalFilters,
    viewer: ApprovalViewer,
  ): Promise<ContractApproval[]> {
    if (USE_MOCK) {
      const list = mockApprovals
        .filter((a) => visibleTo(a, viewer))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return mockDelay(applyFilters(list, filters))
    }
    const { data } = await client.get<ContractApproval[]>('/approvals', {
      params: filters,
    })
    return data
  },

  /** Create the approval request triggered by a contract-stage move. No-op
   *  (returns the existing one) if the customer already has an open request. */
  async create(input: CreateApprovalInput): Promise<ContractApproval> {
    if (USE_MOCK) {
      const existing = mockApprovals.find(
        (a) =>
          a.customerId === input.customer.id &&
          a.status !== APPROVAL_STATUS.REJECTED,
      )
      if (existing) return mockDelay(existing)

      approvalSeq += 1
      eventSeq += 1
      const { customer } = input
      const seniorId = managerOf(customer.assignedAgentId)
      const seniorName = mockAgents.find((a) => a.id === seniorId)?.name
      const status = initialStatus(input.initiatorRole, seniorId)
      const now = new Date().toISOString()

      // The contract was already created (as a draft) by the form. An
      // admin-initiated move needs no approval, so finalize it immediately.
      if (status === APPROVAL_STATUS.APPROVED) {
        await contractsService.setStatus(input.contractId, CONTRACT_STATUS.SIGNED)
      }

      const history: ApprovalEvent[] = [
        {
          id: `ev-${eventSeq}`,
          actorRole: input.initiatorRole,
          actorName: input.actorName,
          action: 'created',
          at: now,
        },
      ]
      // An admin-initiated move is finalized immediately.
      if (status === APPROVAL_STATUS.APPROVED) {
        eventSeq += 1
        history.push({
          id: `ev-${eventSeq}`,
          actorRole: input.initiatorRole,
          actorName: input.actorName,
          action: 'approved',
          at: now,
        })
      }

      const created: ContractApproval = {
        id: `ap-${approvalSeq}`,
        contractId: input.contractId,
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        requirement: customer.requirement,
        agentId: customer.assignedAgentId,
        agentName: customer.assignedAgentName,
        seniorId,
        seniorName,
        status,
        initiatorRole: input.initiatorRole,
        history,
        createdAt: now,
      }
      mockApprovals.unshift(created)
      return mockDelay(created)
    }
    const { data } = await client.post<ContractApproval>('/approvals', input)
    return data
  },

  /** Approve or reject — advances the chain (senior → admin → approved) or ends
   *  it (rejected). Guarded so only the responsible role can act. */
  async decide(
    id: string,
    action: 'approved' | 'rejected',
    actor: ApprovalViewer & { name: string },
    note?: string,
  ): Promise<ContractApproval> {
    if (USE_MOCK) {
      const idx = mockApprovals.findIndex((a) => a.id === id)
      if (idx === -1) throw new Error('Approval not found')
      const approval = mockApprovals[idx]
      if (!canDecide(approval, actor)) throw new Error('Not allowed')

      let status = approval.status
      if (action === 'rejected') {
        status = APPROVAL_STATUS.REJECTED
      } else if (approval.status === APPROVAL_STATUS.PENDING_SENIOR) {
        status = APPROVAL_STATUS.PENDING_ADMIN
      } else if (approval.status === APPROVAL_STATUS.PENDING_ADMIN) {
        status = APPROVAL_STATUS.APPROVED
      }

      // Sync the linked contract: final approval → signed (منعقد), reject →
      // cancelled (فسخ); an intermediate senior approval keeps it a draft.
      if (status === APPROVAL_STATUS.APPROVED) {
        await contractsService.setStatus(
          approval.contractId,
          CONTRACT_STATUS.SIGNED,
        )
      } else if (status === APPROVAL_STATUS.REJECTED) {
        await contractsService.setStatus(
          approval.contractId,
          CONTRACT_STATUS.CANCELLED,
        )
      }

      eventSeq += 1
      const updated: ContractApproval = {
        ...approval,
        status,
        history: [
          ...approval.history,
          {
            id: `ev-${eventSeq}`,
            actorRole: actor.role,
            actorName: actor.name,
            action,
            at: new Date().toISOString(),
            note,
          },
        ],
      }
      mockApprovals[idx] = updated
      return mockDelay(updated)
    }
    const { data } = await client.patch<ContractApproval>(
      `/approvals/${id}`,
      { action, note },
    )
    return data
  },
}
