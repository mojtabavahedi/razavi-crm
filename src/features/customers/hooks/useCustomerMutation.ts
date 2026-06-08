import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { customersService } from '@/services/customers.service'
import { recordActivity } from '@/services/mock/users.mock'
import { toast } from '@/shared/components/ui/toast'
import { ACTIVITY_ACTION, type PipelineStage } from '@/types/enums'
import { useAuth } from '@/shared/hooks/useAuth'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import type { CustomerPayload } from '../schemas/customer.schema'
import type { Customer } from '../types/customer.types'
import { customerKeys } from './useCustomers'

/** Create / update / delete / move-stage mutations with cache invalidation and
 *  success/error notifications (mirrors `usePropertyMutation`). */
export function useCustomerMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('customers')
  const { user } = useAuth()
  const uid = user?.id ?? ''
  // The pipeline/funnel and today's follow-ups on the dashboard are derived
  // from customers, so refresh the dashboard alongside the customer lists.
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: customerKeys.all })
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
  }

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    mutationFn: (payload: CustomerPayload) => customersService.create(payload),
    onSuccess: (created) => {
      recordActivity({
        userId: uid,
        action: ACTIVITY_ACTION.CREATE,
        entity: 'customer',
        target: created.fullName,
      })
      invalidate()
      toast({
        variant: 'success',
        title: t('form.created'),
        description: created.fullName,
      })
    },
    onError,
  })

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CustomerPayload }) =>
      customersService.update(id, payload),
    onSuccess: (updated) => {
      recordActivity({
        userId: uid,
        action: ACTIVITY_ACTION.UPDATE,
        entity: 'customer',
        target: updated.fullName,
      })
      invalidate()
      toast({ variant: 'success', title: t('form.updated') })
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: (id: string) => customersService.remove(id),
    onSuccess: () => {
      recordActivity({
        userId: uid,
        action: ACTIVITY_ACTION.DELETE,
        entity: 'customer',
      })
      invalidate()
      toast({ variant: 'success', title: t('form.deleted') })
    },
    onError,
  })

  /** Optimistic stage move for the Kanban board — the card jumps immediately
   *  and rolls back if the request fails. */
  const moveStage = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: PipelineStage }) =>
      customersService.updateStage(id, stage),
    onSuccess: (updated, { stage }) => {
      recordActivity({
        userId: uid,
        action: ACTIVITY_ACTION.UPDATE,
        entity: 'customer',
        target: `${updated.fullName} → ${t(`stages.${stage}`)}`,
      })
    },
    onMutate: async ({ id, stage }) => {
      await qc.cancelQueries({ queryKey: customerKeys.all })
      const snapshots = qc.getQueriesData<{ data: Customer[] }>({
        queryKey: customerKeys.all,
      })
      for (const [key, value] of snapshots) {
        if (!value?.data) continue
        qc.setQueryData(key, {
          ...value,
          data: value.data.map((c) => (c.id === id ? { ...c, stage } : c)),
        })
      }
      return { snapshots }
    },
    onError: (_err, _vars, context) => {
      context?.snapshots.forEach(([key, value]) => qc.setQueryData(key, value))
      toast({ variant: 'error', title: t('form.error') })
    },
    onSettled: invalidate,
  })

  return { create, update, remove, moveStage }
}
