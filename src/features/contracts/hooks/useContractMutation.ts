import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { contractsService } from '@/services/contracts.service'
import { recordActivity } from '@/services/mock/users.mock'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { ACTIVITY_ACTION } from '@/types/enums'
import { propertyKeys } from '@/features/properties/hooks/useProperties'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import { reportKeys } from '@/features/reports/hooks/useReports'
import type { ContractPayload } from '../schemas/contract.schema'
import { contractKeys } from './useContracts'

/** Create / update / delete mutations with list cache invalidation and
 *  success/error status notifications (mirrors `usePropertyMutation`). */
export function useContractMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('contracts')
  const { user } = useAuth()
  // A contract's lifecycle drives the linked property's listing status, so
  // refresh the property bank alongside the contract list.
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: contractKeys.all })
    qc.invalidateQueries({ queryKey: propertyKeys.all })
    // Revenue, deal counts and KPIs on the dashboard derive from contracts.
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
    // Management reports (revenue, performance, settlement, breakdowns) too.
    qc.invalidateQueries({ queryKey: reportKeys.all })
  }

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    mutationFn: (payload: ContractPayload) => contractsService.create(payload),
    onSuccess: (created) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.CONTRACT,
        entity: 'contract',
        target: created.number,
      })
      invalidate()
      toast({
        variant: 'success',
        title: t('form.created'),
        description: created.number,
      })
    },
    onError,
  })

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ContractPayload }) =>
      contractsService.update(id, payload),
    onSuccess: (updated) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.UPDATE,
        entity: 'contract',
        target: updated.number,
      })
      invalidate()
      toast({ variant: 'success', title: t('form.updated') })
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: (id: string) => contractsService.remove(id),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('form.deleted') })
    },
    onError,
  })

  return { create, update, remove }
}
