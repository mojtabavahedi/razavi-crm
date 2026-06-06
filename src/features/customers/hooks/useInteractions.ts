import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { customersService } from '@/services/customers.service'
import { toast } from '@/shared/components/ui/toast'
import type { InteractionPayload } from '../schemas/interaction.schema'
import { customerKeys } from './useCustomers'

/** Interaction history (calls / visits / notes) for one customer. */
export function useInteractions(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.interactions(customerId ?? ''),
    queryFn: () => customersService.getInteractions(customerId as string),
    enabled: Boolean(customerId),
  })
}

/** Archived SMS for one customer. */
export function useSmsMessages(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.sms(customerId ?? ''),
    queryFn: () => customersService.getSmsMessages(customerId as string),
    enabled: Boolean(customerId),
  })
}

/** Log a new call / visit / note against a customer. */
export function useInteractionMutation(customerId: string) {
  const qc = useQueryClient()
  const { t } = useTranslation('customers')

  return useMutation({
    mutationFn: (
      payload: InteractionPayload & {
        agentName: string
        propertyTitle?: string
      },
    ) => customersService.addInteraction(customerId, payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: customerKeys.interactions(customerId),
      })
      // Refresh the customer (lastContactAt changed) and any lists.
      qc.invalidateQueries({ queryKey: customerKeys.all })
      toast({ variant: 'success', title: t('interactions.logged') })
    },
    onError: () => toast({ variant: 'error', title: t('form.error') }),
  })
}
