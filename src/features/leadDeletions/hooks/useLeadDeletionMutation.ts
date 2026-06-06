import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { leadDeletionsService } from '@/services/leadDeletions.service'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { ROLE } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import { customerKeys } from '@/features/customers/hooks/useCustomers'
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: customerKeys.all })
      qc.invalidateQueries({ queryKey: leadDeletionKeys.all })
      toast({ variant: 'success', title: t('toast.deleted') })
    },
    onError: () => toast({ variant: 'error', title: t('toast.error') }),
  })

  return { remove }
}
