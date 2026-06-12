import { useMemo } from 'react'
import { useAuth } from '@/shared/hooks/useAuth'
import { ROLE, isFullAccessRole } from '@/types/enums'
import { useApprovals } from '@/features/approvals/hooks/useApprovals'
import { canDecide } from '@/services/approvals.service'
import { useEditRequests } from '@/features/contracts/hooks/useEditRequests'
import { useAssignmentRequests } from '@/features/properties/hooks/useAssignmentRequests'
import { canDecideAssignment } from '@/services/assignmentRequests.service'

/** A category of actionable item the notification bell surfaces. */
export type NotificationType = 'approval' | 'edit' | 'assignment'

export interface NotificationItem {
  id: string
  type: NotificationType
  /** Primary line (e.g. contract number / file code / customer name). */
  title: string
  /** Secondary line (e.g. who filed it). */
  subtitle?: string
  /** Route to open when the item is clicked. */
  to: string
}

/** Aggregates the requests + tickets awaiting the current user's action into a
 *  single notification feed: contract approvals they can decide, incoming
 *  contract edit-requests and incoming file assignment-requests. Each item
 *  links to the page where it can be handled. */
export function useNotifications(): {
  items: NotificationItem[]
  count: number
} {
  const { user } = useAuth()
  const { data: approvals = [] } = useApprovals({})
  const { data: editRequests = [] } = useEditRequests()
  const { data: assignmentRequests = [] } = useAssignmentRequests()

  const isEditRecipient =
    user?.role === ROLE.SENIOR || isFullAccessRole(user?.role ?? ROLE.AGENT)

  return useMemo(() => {
    const items: NotificationItem[] = []

    // 1) Contract approvals awaiting this user's decision.
    for (const a of approvals) {
      if (canDecide(a, user)) {
        items.push({
          id: `approval-${a.id}`,
          type: 'approval',
          title: a.customerName,
          subtitle: a.agentName,
          to: '/contracts',
        })
      }
    }

    // 2) Incoming contract edit-requests addressed to this user.
    if (isEditRecipient) {
      for (const r of editRequests) {
        if (r.status === 'open') {
          items.push({
            id: `edit-${r.id}`,
            type: 'edit',
            title: r.contractNumber,
            subtitle: r.requesterName,
            to: '/contracts',
          })
        }
      }
    }

    // 3) Incoming file assignment-requests this user can approve.
    for (const r of assignmentRequests) {
      if (canDecideAssignment(r, user)) {
        items.push({
          id: `assignment-${r.id}`,
          type: 'assignment',
          title: r.propertyCode,
          subtitle: r.requesterName,
          to: '/properties',
        })
      }
    }

    return { items, count: items.length }
  }, [approvals, editRequests, assignmentRequests, isEditRecipient, user])
}
