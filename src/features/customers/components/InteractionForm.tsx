import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Textarea } from '@/shared/components/ui/textarea'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { INTERACTION_TYPE } from '@/types/enums'
import { useProperties } from '@/features/properties/hooks/useProperties'
import {
  createInteractionSchema,
  type InteractionFormValues,
  type InteractionPayload,
} from '../schemas/interaction.schema'
import { useInteractionMutation } from '../hooks/useInteractions'
import type { Customer } from '../types/customer.types'

interface InteractionFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer
}

export function InteractionForm({
  open,
  onOpenChange,
  customer,
}: InteractionFormProps) {
  const { t } = useTranslation('customers')
  const { t: tCommon } = useTranslation('common')
  const { user } = useAuth()
  const displayName = useDisplayName(user)
  const log = useInteractionMutation(customer.id)

  // The property dropdown is only needed for visits; pull a generous page.
  const { data: properties } = useProperties({ perPage: 200 })

  const schema = useMemo(() => createInteractionSchema(tCommon), [tCommon])

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<InteractionFormValues, unknown, InteractionPayload>({
    resolver: zodResolver(schema),
    defaultValues: { type: INTERACTION_TYPE.CALL, propertyId: '' },
  })

  const isVisit = watch('type') === INTERACTION_TYPE.VISIT

  const onSubmit = handleSubmit(async (values) => {
    const propertyTitle = values.propertyId
      ? properties?.data.find((p) => p.id === values.propertyId)?.title
      : undefined
    try {
      await log.mutateAsync({
        ...values,
        propertyId: isVisit ? values.propertyId : undefined,
        agentName: displayName || customer.assignedAgentName,
        propertyTitle: isVisit ? propertyTitle : undefined,
      })
      reset({ type: INTERACTION_TYPE.CALL, propertyId: '' })
      onOpenChange(false)
    } catch {
      // Error toast handled by the mutation.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('interactions.formTitle')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label>{t('interactions.typeLabel')}</Label>
            <Select {...register('type')}>
              {Object.values(INTERACTION_TYPE).map((it) => (
                <option key={it} value={it}>
                  {t(`interactionTypes.${it}`)}
                </option>
              ))}
            </Select>
          </div>

          {isVisit && (
            <div className="space-y-1.5">
              <Label>{t('interactions.propertyLabel')}</Label>
              <Select {...register('propertyId')}>
                <option value="">{t('interactions.noProperty')}</option>
                {properties?.data.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{t('interactions.bodyLabel')}</Label>
            <Textarea
              rows={4}
              placeholder={t('interactions.bodyPlaceholder')}
              {...register('body')}
            />
            {errors.body && (
              <p className="text-xs text-destructive">{errors.body.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('actions.cancel', { ns: 'common' })}
            </Button>
            <Button type="submit" disabled={log.isPending}>
              {log.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('interactions.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
