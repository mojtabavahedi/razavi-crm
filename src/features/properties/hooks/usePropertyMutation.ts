import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { propertiesService } from '@/services/properties.service'
import { recordActivity } from '@/services/mock/users.mock'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { ACTIVITY_ACTION } from '@/types/enums'
import type { PropertyPayload } from '../schemas/property.schema'
import type { PropertyAssignment } from '../types/property.types'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import { reportKeys } from '@/features/reports/hooks/useReports'
import { propertyKeys } from './useProperties'

/** Create / update / delete mutations with list cache invalidation and
 *  success/error status notifications. */
export function usePropertyMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('properties')
  const { user } = useAuth()
  // Active-file counts and team stats on the dashboard derive from the property
  // bank, so refresh the dashboard alongside the property lists.
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: propertyKeys.all })
    qc.invalidateQueries({ queryKey: dashboardKeys.all })
    // The active-files KPI in the management reports tracks the property bank.
    qc.invalidateQueries({ queryKey: reportKeys.all })
  }

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    // New files are owned by their creator so ownership scoping applies.
    mutationFn: (payload: PropertyPayload) =>
      propertiesService.create(payload, user?.id),
    onSuccess: (created) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.CREATE,
        entity: 'property',
        target: `${created.code} — ${created.title}`,
      })
      invalidate()
      toast({
        variant: 'success',
        title: t('form.created'),
        description: created.code,
      })
    },
    onError,
  })

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PropertyPayload }) =>
      propertiesService.update(id, payload),
    onSuccess: (updated) => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.UPDATE,
        entity: 'property',
        target: updated.code,
      })
      invalidate()
      toast({ variant: 'success', title: t('form.updated') })
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: (id: string) => propertiesService.remove(id),
    onSuccess: () => {
      recordActivity({
        userId: user?.id ?? '',
        action: ACTIVITY_ACTION.DELETE,
        entity: 'property',
      })
      invalidate()
      toast({ variant: 'success', title: t('form.deleted') })
    },
    onError,
  })

  const assign = useMutation({
    mutationFn: ({
      id,
      ...assignment
    }: { id: string } & PropertyAssignment) =>
      propertiesService.assign(id, assignment),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('assign.done') })
    },
    onError,
  })

  return { create, update, remove, assign }
}
