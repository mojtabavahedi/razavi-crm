import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { usersService } from '@/services/users.service'
import { toast } from '@/shared/components/ui/toast'
import type { UserStatus } from '@/types/enums'
import type { UserPayload } from '../schemas/user.schema'
import { userKeys } from './useUsers'

/** Create / update / toggle-status mutations with cache invalidation and
 *  status notifications (mirrors `usePropertyMutation`). */
export function useUserMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('users')
  const invalidate = () => qc.invalidateQueries({ queryKey: userKeys.all })

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    mutationFn: ({
      payload,
      managerId,
    }: {
      payload: UserPayload
      managerId?: string
    }) => usersService.create(payload, managerId),
    onSuccess: (created) => {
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
    mutationFn: ({ id, payload }: { id: string; payload: UserPayload }) =>
      usersService.update(id, payload),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('form.updated') })
    },
    onError,
  })

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      usersService.setStatus(id, status),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('form.statusChanged') })
    },
    onError,
  })

  return { create, update, setStatus }
}
