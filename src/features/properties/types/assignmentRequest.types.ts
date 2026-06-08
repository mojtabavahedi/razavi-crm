import type { Role } from '@/types/enums'

export type AssignmentRequestStatus = 'open' | 'approved' | 'rejected'

/** A ticket a regular advisor (مشاور عادی) files to request a property file be
 *  allocated to them. It is addressed to their managing senior advisor (or the
 *  system manager when they have no senior). On approval the file is added to
 *  the requester's allocations (تخصیص فایل). */
export interface AssignmentRequest {
  id: string
  propertyId: string
  propertyCode: string
  propertyTitle: string
  requesterId: string
  requesterName: string
  requesterRole: Role
  /** The senior the ticket is addressed to; undefined when it goes to admin. */
  recipientId?: string
  recipientRole: Role
  note?: string
  status: AssignmentRequestStatus
  createdAt: string
}
