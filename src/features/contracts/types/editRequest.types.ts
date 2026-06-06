import type { Role } from '@/types/enums'

export type EditRequestStatus = 'open' | 'resolved'

/** A ticket asking a higher role to edit a contract: a regular agent tickets
 *  their senior; a senior tickets the system manager for their own deals. */
export interface EditRequest {
  id: string
  contractId: string
  contractNumber: string
  requesterId: string
  requesterName: string
  requesterRole: Role
  /** Who the ticket is addressed to (senior or admin). */
  recipientRole: Role
  /** Specific senior id when `recipientRole` is senior; undefined for admin. */
  recipientId?: string
  details: string
  status: EditRequestStatus
  createdAt: string
}
