import { useEffect, useMemo, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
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
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import {
  CUSTOMER_SOURCE,
  PIPELINE_STAGE,
  PROPERTY_TYPE,
  TRANSACTION_TYPE,
  isFullAccessRole,
} from '@/types/enums'
import { useAuth } from '@/shared/hooks/useAuth'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toLatinDigits } from '@/shared/utils/persian'
import {
  createCustomerSchema,
  type CustomerFormValues,
  type CustomerPayload,
} from '../schemas/customer.schema'
import { useCustomerMutation } from '../hooks/useCustomerMutation'
import { useScopedAgents, useCustomerHistory } from '../hooks/useCustomers'
import { formatPrice } from '@/shared/utils/formatters'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { CUSTOMER_SOURCE as SRC } from '@/types/enums'
import type { Customer } from '../types/customer.types'

interface CustomerFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When provided, the form edits this customer; otherwise it creates. */
  customer?: Customer
}

/** Comma/، separated regions. Keeps the raw text in local state so a space can
 *  be typed mid- or end-of-word (a multi-word district like «احمد آباد»); only
 *  the stored array is split/trimmed, not the visible text. */
function RegionsInput({
  value,
  onChange,
}: {
  value: string[]
  onChange: (next: string[]) => void
}) {
  const [text, setText] = useState(() => value.join('، '))
  return (
    <Input
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        onChange(
          e.target.value
            .split(/[،,]/)
            .map((s) => s.trim())
            .filter(Boolean),
        )
      }}
    />
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function CustomerForm({
  open,
  onOpenChange,
  customer,
}: CustomerFormProps) {
  const { t, i18n } = useTranslation(['customers', 'properties', 'common'])
  const { t: tCommon } = useTranslation('common')
  const { create, update } = useCustomerMutation()
  const { data: agents = [] } = useScopedAgents()
  const { user } = useAuth()
  const isEdit = Boolean(customer)
  // When editing a customer already advanced past «درخواست باز» into the funnel,
  // the stage field is shown read-only (the dropdown only offers the two
  // registration choices) so the form can't yank them out of the pipeline (#8).
  const lockedStage =
    isEdit &&
    !!customer &&
    customer.stage !== PIPELINE_STAGE.INITIAL &&
    customer.stage !== PIPELINE_STAGE.REGISTERED
  // Full-access roles (مدیر سیستم / مشاور حقوقی) choose the owning advisor (or
  // leave it unassigned). A regular/senior advisor's new customer auto-belongs
  // to them, so the advisor picker is hidden and the owner is set on submit.
  const isFullAccess = !!user && isFullAccessRole(user.role)
  const autoOwn = !isEdit && !isFullAccess
  const showAgentField = isFullAccess || isEdit

  const schema = useMemo(() => createCustomerSchema(tCommon), [tCommon])

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CustomerFormValues, unknown, CustomerPayload>({
    resolver: zodResolver(schema),
    defaultValues: customer
      ? {
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email ?? '',
          source: customer.source,
          stage: customer.stage,
          assignedAgentId: customer.assignedAgentId,
          pastDealsCount: customer.pastDealsCount,
          referrerName: customer.referrerName,
          residence: customer.residence,
          requirement: {
            transactionType: customer.requirement.transactionType,
            propertyType: customer.requirement.propertyType,
            regions: customer.requirement.regions,
            minRooms: customer.requirement.minRooms,
            minArea: customer.requirement.minArea,
            maxArea: customer.requirement.maxArea,
            budgetMin: customer.requirement.budgetMin,
            budgetMax: customer.requirement.budgetMax,
            note: customer.requirement.note,
          },
        }
      : {
          // New customers default to a «ثبت اولیه» quick registration; the
          // requirement is optional until they're moved into «درخواست باز».
          stage: PIPELINE_STAGE.INITIAL,
          requirement: { regions: [] },
        },
  })

  const amountHint = (raw: unknown): string => {
    const n = Number(toLatinDigits(String(raw ?? '')))
    return Number.isFinite(n) && n > 0 ? formatPriceUnit(n, i18n.language) : ''
  }

  // Returning-customer auto-fill (#2/#3): once a complete phone is entered, look
  // up the agency history. If the customer has prior deals, their job/residence/
  // deal info are filled automatically and shown read-only. Referrer is asked
  // only when the lead source is «معرفی».
  const { formatDate } = useDateFormat()
  const phone = watch('phone')
  const source = watch('source')
  const normalizedPhone = toLatinDigits(String(phone ?? '')).trim()
  const { data: history } = useCustomerHistory(
    isEdit ? undefined : normalizedPhone,
  )
  const hasHistory = Boolean(history && history.pastDealsCount > 0)
  const showReferrer = source === SRC.REFERRAL

  useEffect(() => {
    if (isEdit || !history) return
    setValue('pastDealsCount', history.pastDealsCount)
    if (history.job) setValue('job', history.job)
    if (history.residence) setValue('residence', history.residence)
  }, [history, isEdit, setValue])

  /** Register options for an optional number input: a blank value becomes
   *  `undefined` (not 0) so unset bounds don't skew Smart Matching or display. */
  const numberField = {
    setValueAs: (v: unknown) =>
      v === '' || v == null ? undefined : Number(toLatinDigits(String(v))),
  }
  // Optional enum <Select>s send '' when blank, which fails `z.enum(...).optional()`
  // (it allows undefined, not ''). Map '' → undefined so a «ثبت اولیه» customer
  // can be saved without choosing a requirement (#9).
  const emptyToUndef = {
    setValueAs: (v: unknown) => (v ? String(v) : undefined),
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isEdit && customer) {
        await update.mutateAsync({ id: customer.id, payload: values })
      } else {
        // An advisor's new customer is automatically owned by them.
        const payload =
          autoOwn && user
            ? { ...values, assignedAgentId: user.id }
            : values
        await create.mutateAsync(payload)
      }
      onOpenChange(false)
    } catch {
      // Error toast is raised by the mutation; keep the dialog open to retry.
    }
  })

  const pending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('form.editTitle') : t('form.createTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {t('form.basicSection')}
            </h3>

            <Field label={t('fields.fullName')} error={errors.fullName?.message}>
              <Input {...register('fullName')} />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t('fields.phone')} error={errors.phone?.message}>
                <Input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  className="text-start"
                  {...register('phone', {
                    setValueAs: (v) => toLatinDigits(String(v ?? '')).trim(),
                  })}
                />
              </Field>

              <Field label={t('fields.email')} error={errors.email?.message}>
                <Input type="email" dir="ltr" className="text-start" {...register('email')} />
              </Field>

              <Field label={t('fields.source')} error={errors.source?.message}>
                <Select {...register('source')}>
                  <option value="">—</option>
                  {Object.values(CUSTOMER_SOURCE).map((s) => (
                    <option key={s} value={s}>
                      {t(`sources.${s}`)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t('fields.stage')} error={errors.stage?.message}>
                {lockedStage ? (
                  // A customer already advanced into the funnel keeps their stage
                  // (the field only offers the two registration choices).
                  <Input value={t(`stages.${customer!.stage}`)} readOnly />
                ) : (
                  <Select {...register('stage')}>
                    {/* Only two states: «ثبت مشتری» (quick register) and
                        «درخواست باز» (full need → needs-matching system) (#8). */}
                    {[PIPELINE_STAGE.INITIAL, PIPELINE_STAGE.REGISTERED].map((s) => (
                      <option key={s} value={s}>
                        {t(`stageChoice.${s}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              {showAgentField && (
                <Field
                  label={t('fields.agent')}
                  error={errors.assignedAgentId?.message}
                >
                  <Select {...register('assignedAgentId')}>
                    <option value="">{t('form.unassigned')}</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {t('form.historySection')}
            </h3>

            {hasHistory && (
              <p className="rounded-md bg-emerald-500/10 p-2 text-xs text-emerald-700">
                {t('form.historyFound', { count: history!.pastDealsCount })}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label={t('fields.job')}>
                <Input {...register('job')} readOnly={hasHistory} />
              </Field>
              <Field label={t('fields.residence')}>
                <Input {...register('residence')} readOnly={hasHistory} />
              </Field>
              {showReferrer && (
                <Field label={t('fields.referrerName')}>
                  <Input {...register('referrerName')} />
                </Field>
              )}
              {hasHistory && (
                <Field
                  label={t('fields.pastDealsCount')}
                  error={errors.pastDealsCount?.message}
                >
                  <Input
                    inputMode="numeric"
                    readOnly
                    {...register('pastDealsCount', numberField)}
                  />
                </Field>
              )}
            </div>

            {hasHistory && history!.deals.length > 0 && (
              <div className="space-y-1.5 rounded-md border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('form.pastDealsTitle')}
                </p>
                <ul className="space-y-1.5">
                  {history!.deals.map((d) => (
                    <li
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <span>
                        {d.propertyTitle}
                        <span className="text-muted-foreground">
                          {' '}
                          ·{' '}
                          {t(`transactionType.${d.transactionType}`, {
                            ns: 'properties',
                          })}{' '}
                          · {formatDate(d.date)}
                        </span>
                      </span>
                      <span className="font-medium" dir="ltr">
                        {formatPrice(d.value, i18n.language)} {t('toman', { ns: 'contracts' })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {t('form.requirementSection')}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={t('fields.transactionType')}
                error={errors.requirement?.transactionType?.message}
              >
                <Select {...register('requirement.transactionType', emptyToUndef)}>
                  <option value="">{t('profile.anyType')}</option>
                  {Object.values(TRANSACTION_TYPE).map((tr) => (
                    <option key={tr} value={tr}>
                      {t(`transactionType.${tr}`, { ns: 'properties' })}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label={t('fields.propertyType')}
                error={errors.requirement?.propertyType?.message}
              >
                <Select {...register('requirement.propertyType', emptyToUndef)}>
                  <option value="">{t('profile.anyType')}</option>
                  {Object.values(PROPERTY_TYPE).map((tp) => (
                    <option key={tp} value={tp}>
                      {t(`types.${tp}`, { ns: 'properties' })}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field
              label={t('fields.regions')}
              error={errors.requirement?.regions?.message}
            >
              <Controller
                control={control}
                name="requirement.regions"
                render={({ field }) => (
                  <RegionsInput
                    value={field.value ?? []}
                    onChange={field.onChange}
                  />
                )}
              />
              <p className="text-xs text-muted-foreground">
                {t('form.regionsHint')}
              </p>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field
                label={t('fields.minRooms')}
                error={errors.requirement?.minRooms?.message}
              >
                <Input
                  inputMode="numeric"
                  {...register('requirement.minRooms', numberField)}
                />
              </Field>
              <Field
                label={t('fields.minArea')}
                error={errors.requirement?.minArea?.message}
              >
                <Input
                  inputMode="numeric"
                  {...register('requirement.minArea', numberField)}
                />
              </Field>
              <Field
                label={t('fields.maxArea')}
                error={errors.requirement?.maxArea?.message}
              >
                <Input
                  inputMode="numeric"
                  {...register('requirement.maxArea', numberField)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={t('fields.budgetMin')}
                error={errors.requirement?.budgetMin?.message}
              >
                <Input
                  inputMode="numeric"
                  {...register('requirement.budgetMin', numberField)}
                />
                {amountHint(watch('requirement.budgetMin')) && (
                  <p className="text-xs text-muted-foreground">
                    {amountHint(watch('requirement.budgetMin'))}
                  </p>
                )}
              </Field>
              <Field
                label={t('fields.budgetMax')}
                error={errors.requirement?.budgetMax?.message}
              >
                <Input
                  inputMode="numeric"
                  {...register('requirement.budgetMax', numberField)}
                />
                {amountHint(watch('requirement.budgetMax')) && (
                  <p className="text-xs text-muted-foreground">
                    {amountHint(watch('requirement.budgetMax'))}
                  </p>
                )}
              </Field>
            </div>

            <Field label={t('fields.note')}>
              <Textarea {...register('requirement.note')} />
            </Field>
          </section>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('actions.cancel', { ns: 'common' })}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? t('form.submitEdit') : t('form.submitCreate')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
