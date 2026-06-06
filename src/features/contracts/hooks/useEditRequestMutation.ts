import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  editRequestsService,
  type CreateEditRequestInput,
} from '@/services/editRequests.service'
import { toast } from '@/shared/components/ui/toast'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { ROLE } from '@/types/enums'
import type { Contract } from '../types/contract.types'
import { editRequestKeys } from './useEditRequests'

/** Submit an edit-request ticket + resolve incoming ones. */
export function useEditRequestMutation() {
  const qc = useQueryClient()
  const { t } = useTranslation('contracts')
  const { user } = useAuth()
  const requesterName = useDisplayName(user)
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: editRequestKeys.all })

  const onError = () => toast({ variant: 'error', title: t('form.error') })

  const create = useMutation({
    mutationFn: ({ contract, details }: { contract: Contract; details: string }) =>
      editRequestsService.create({
        contract,
        requester: {
          id: user?.id ?? '',
          role: user?.role ?? ROLE.AGENT,
          name: requesterName,
        },
        details,
      } satisfies CreateEditRequestInput),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('editRequest.sent') })
    },
    onError,
  })

  const resolve = useMutation({
    mutationFn: (id: string) => editRequestsService.resolve(id),
    onSuccess: () => {
      invalidate()
      toast({ variant: 'success', title: t('editRequest.resolved') })
    },
    onError,
  })

  return { create, resolve }
}
