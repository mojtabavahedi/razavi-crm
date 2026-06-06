import type { ApprovalStatus, Role } from '@/types/enums'
import type { CustomerRequirement } from '@/features/customers/types/customer.types'

/** One entry in an approval's audit trail (who did what, when). */
export interface ApprovalEvent {
  id: string
  /** Role of the actor that produced the event. */
  actorRole: Role
  actorName: string
  action: 'created' | 'approved' | 'rejected'
  at: string
  note?: string
}

/** A contract-approval request, created automatically when a customer reaches
 *  the pipeline contract stage. The deal is "final" only once `status` is
 *  `approved` (admin moves are auto-approved). */
export interface ContractApproval {
  id: string
  /** The draft contract auto-created for this deal; its status follows the
   *  approval outcome (draft → signed on approve, cancelled on reject). */
  contractId: string
  customerId: string
  customerName: string
  customerPhone: string
  /** Snapshot of the customer's brief so the deal can be read from here. */
  requirement: CustomerRequirement
  /** Deal-owning advisor. */
  agentId: string
  agentName: string
  /** Senior advisor responsible for the first approval step (if any). */
  seniorId?: string
  seniorName?: string
  status: ApprovalStatus
  /** Role that moved the customer into the contract stage. */
  initiatorRole: Role
  history: ApprovalEvent[]
  createdAt: string
}

/** Filter set for the approvals list. */
export interface ApprovalFilters {
  status?: ApprovalStatus
  search?: string
}
