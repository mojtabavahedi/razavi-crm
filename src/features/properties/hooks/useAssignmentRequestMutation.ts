import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  assignmentRequestsService,
  type CreateAssignmentRequestInput,
} from '@/services/assignmentRequests.service'
import { toast } from '@/shared/components/ui/toast'
import { recordActivity } from '@/services/mock/users.mock'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { ACTIVITY_ACTION, ROLE } from '@/types/enums'
import type { Property } from '../types/property.types'
import { customerKeys } from '@/features/customers/hooks/useCustomers'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import { propertyKeys } from './useProperties'
import { assignmentRequestKeys } from './useAssignmentRequests'

/** Submit an assignment-request ticket + decide incoming ones. */
export function useAssignmentRequestMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('properties')
  const { user } = useAuth()
  const requesterName = useDisplayName(user)

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: assignmentRequestKeys.all })
    qc.invalidateQueries({ queryKey: propertyKeys.all })
    // Approving allocates a file (clears a customer's «در انتظار تخصیص» flag),
    // which moves the funnel forward — refresh customers + the dashboard too.
    qc.invalidateQueries({ queryKey: customerKeys.all })
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
  }
  const onError = () =>
    toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    mutationFn: ({ property, note }: { property: Property; note?: string }) =>
      assignmentRequestsService.create({
        property,
        requester: {
          id: user?.id ?? '',
          role: user?.role ?? ROLE.AGENT,
          name: requesterName,
        },
        note,
      } satisfies CreateAssignmentRequestInput),
    onSuccess: (_data, vars) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.UPDATE,
        entity: 'property',
        target: `${t('assignRequest.request')} — ${vars.property.code}`,
      })
      invalidate()
      toast({ variant: 'success', title: t('assignRequest.sent') })
    },
    onError,
  })

  const decide = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string
      action: 'approve' | 'reject'
    }) => assignmentRequestsService.decide(id, action),
    onSuccess: (_data, vars) => {
      invalidate()
      toast({
        variant: 'success',
        title:
          vars.action === 'approve'
            ? t('assignRequest.approved')
            : t('assignRequest.rejected'),
      })
    },
    onError,
  })

  return { create, decide }
}
