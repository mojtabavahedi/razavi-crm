import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { leadDeletionsService } from '@/services/leadDeletions.service'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { recordActivity } from '@/services/mock/users.mock'
import { ACTIVITY_ACTION, ROLE } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import { customerKeys } from '@/features/customers/hooks/useCustomers'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import { leadDeletionKeys } from './useLeadDeletions'

/** Record a deletion reason and remove the lead. Invalidates both the customer
 *  list (the card disappears) and the deletions audit log. */
export function useLeadDeletionMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('leadDeletions')
  const { user } = useAuth()
  const actorName = useDisplayName(user)

  const remove = useMutation({
    mutationFn: ({
      customer,
      reason,
    }: {
      customer: Customer
      reason: string
    }) =>
      leadDeletionsService.create(customer, reason, {
        id: user?.id ?? '',
        name: actorName,
        role: user?.role ?? ROLE.AGENT,
      }),
    onSuccess: (_data, { customer }) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.DELETE,
        entity: 'customer',
        target: customer.fullName,
      })
      qc.invalidateQueries({ queryKey: customerKeys.all })
      qc.invalidateQueries({ queryKey: leadDeletionKeys.all })
      // Removing a lead changes the funnel/open-request counts on the dashboard.
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast({ variant: 'success', title: t('toast.deleted') })
    },
    onError: () => toast({ variant: 'error', title: t('toast.error') }),
  })

  return { remove }
}
