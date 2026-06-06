import type { PipelineStage, Role } from '@/types/enums'

/** An audit record of a pipeline lead (customer) that was removed from one of
 *  the early stages (تماس اولیه / بازدید / مذاکره). Captured so supervisors can
 *  monitor why leads are being dropped. */
export interface LeadDeletion {
  id: string
  /** The removed customer's id (the customer record itself is gone). */
  customerId: string
  customerName: string
  customerPhone: string
  /** Pipeline stage the lead was in when it was removed. */
  stage: PipelineStage
  /** Owning advisor of the removed lead. */
  agentId: string
  agentName: string
  /** Mandatory reason the lead was removed (علت حذف). */
  reason: string
  /** Who performed the removal. */
  deletedById: string
  deletedByName: string
  deletedByRole: Role
  deletedAt: string
}

/** Filter set for the deletions monitor. */
export interface LeadDeletionFilters {
  stage?: PipelineStage
  /** Ownership scope — restrict to these advisor ids. Undefined = unrestricted. */
  agentIds?: string[]
}
