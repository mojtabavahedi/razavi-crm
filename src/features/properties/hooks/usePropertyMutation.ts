import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { propertiesService } from '@/services/properties.service'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import type { PropertyPayload } from '../schemas/property.schema'
import type { PropertyAssignment } from '../types/property.types'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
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
  }

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    // New files are owned by their creator so ownership scoping applies.
    mutationFn: (payload: PropertyPayload) =>
      propertiesService.create(payload, user?.id),
    onSuccess: (created) => {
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
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('form.updated') })
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: (id: string) => propertiesService.remove(id),
    onSuccess: () => {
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
