import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { approvalsService } from '@/services/approvals.service'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { ROLE } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import { contractKeys } from '@/features/contracts/hooks/useContracts'
import { propertyKeys } from '@/features/properties/hooks/useProperties'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import { reportKeys } from '@/features/reports/hooks/useReports'
import { approvalKeys } from './useApprovals'

/** Create (triggered by a contract-stage move) + approve/reject decisions. */
export function useApprovalMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('approvals')
  const { user } = useAuth()
  const actorName = useDisplayName(user)
  // Approvals drive the linked contract's status, which in turn drives the
  // linked property's listing status — refresh all three lists.
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: approvalKeys.all })
    qc.invalidateQueries({ queryKey: contractKeys.all })
    qc.invalidateQueries({ queryKey: propertyKeys.all })
    // A decision can sign/cancel a contract and free/reserve a property, all of
    // which feed the dashboard and the management reports — keep both in sync.
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
    qc.invalidateQueries({ queryKey: reportKeys.all })
  }

  const onError = () => toast({ variant: 'error', title: t('toast.error') })

  // Triggered after the contract form creates the draft for a contract-stage
  // customer. The initiator role + actor name come from the current session.
  const create = useMutation({
    mutationFn: ({
      customer,
      contractId,
    }: {
      customer: Customer
      contractId: string
    }) =>
      approvalsService.create({
        contractId,
        customer,
        initiatorRole: user?.role ?? ROLE.AGENT,
        actorName,
      }),
    onSuccess: () => invalidate(),
    onError,
  })

  const decide = useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string
      action: 'approved' | 'rejected'
      note?: string
    }) =>
      approvalsService.decide(
        id,
        action,
        { id: user?.id ?? '', role: user?.role ?? 'agent', name: actorName },
        note,
      ),
    onSuccess: (_data, vars) => {
      invalidate()
      toast({
        variant: 'success',
        title:
          vars.action === 'approved' ? t('toast.approved') : t('toast.rejected'),
      })
    },
    onError,
  })

  return { create, decide }
}
