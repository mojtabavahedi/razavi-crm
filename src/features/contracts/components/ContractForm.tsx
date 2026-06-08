import { useEffect, useMemo } from 'react'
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
import { DateField } from '@/shared/components/ui/DateField'
import { Textarea } from '@/shared/components/ui/textarea'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import {
  CONTRACT_STATUS,
  LISTING_STATUS,
  TRANSACTION_TYPE,
  isFullAccessRole,
} from '@/types/enums'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toLatinDigits } from '@/shared/utils/persian'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useProperties } from '@/features/properties/hooks/useProperties'
import { useScopedAgents } from '@/features/customers/hooks/useCustomers'
import {
  createContractSchema,
  type ContractFormValues,
  type ContractPayload,
} from '../schemas/contract.schema'
import { useContractMutation } from '../hooks/useContractMutation'
import {
  DEFAULT_AGENT_SHARE,
  computeCommission,
  defaultCommissionRate,
} from '../utils/commission'
import { CommissionSummary } from './CommissionSummary'
import { PropertyCombobox } from './PropertyCombobox'
import type { Contract } from '../types/contract.types'

interface ContractFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When provided, the form edits this contract; otherwise it creates. */
  contract?: Contract
  /** Seed values for a new contract (opened from a contract-stage customer). */
  prefill?: Partial<ContractFormValues>
  /** Called with the created contract after a successful create (not edit). */
  onCreated?: (contract: Contract) => void
  /** When true the status picker is hidden and every submission is filed as a
   *  draft, regardless of role. Set for the sales-funnel contract form. */
  forceDraft?: boolean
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

export function ContractForm({
  open,
  onOpenChange,
  contract,
  prefill,
  onCreated,
  forceDraft = false,
}: ContractFormProps) {
  const { t, i18n } = useTranslation(['contracts', 'properties', 'common', 'users'])
  const { t: tCommon } = useTranslation('common')
  const { create, update } = useContractMutation()
  const { user } = useAuth()
  // Only the system manager sets the status and edits the commission rates;
  // everyone else's submissions are drafts at the default tariff. In the sales
  // funnel (`forceDraft`) the status picker is hidden for everyone, the manager
  // included, and the contract is always filed as a draft.
  const canSetStatus = !!user && isFullAccessRole(user.role) && !forceDraft
  const isAdmin = !!user && isFullAccessRole(user.role)
  const { agentIds } = useDataScope()
  const { data: propertyData } = useProperties({
    page: 1,
    perPage: 200,
    agentIds: agentIds ?? undefined,
  })
  const { data: agents = [] } = useScopedAgents()
  const properties = propertyData?.data ?? []
  const isEdit = Boolean(contract)

  // Senior advisors are those who manage at least one other advisor, so their
  // role can be shown next to the name in the advisor dropdown.
  const seniorIds = useMemo(
    () => new Set(agents.map((a) => a.managerId).filter(Boolean) as string[]),
    [agents],
  )

  // The sales-funnel form (`forceDraft`) requires every field to be filled.
  const schema = useMemo(
    () => createContractSchema(tCommon, { strict: forceDraft }),
    [tCommon, forceDraft],
  )

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ContractFormValues, unknown, ContractPayload>({
    resolver: zodResolver(schema),
    defaultValues: contract
      ? {
          type: contract.type,
          status: contract.status,
          propertyId: contract.propertyId,
          seller: contract.seller,
          buyer: contract.buyer,
          agentId: contract.agentId,
          price: contract.price,
          deposit: contract.deposit,
          rent: contract.rent,
          commissionRate: contract.commissionRate,
          agentSharePercent: contract.agentSharePercent,
          signedAt: contract.signedAt.slice(0, 10),
          note: contract.note,
        }
      : {
          type: TRANSACTION_TYPE.SALE,
          status: CONTRACT_STATUS.DRAFT,
          seller: { name: '', phone: '' },
          buyer: { name: '', phone: '' },
          commissionRate: defaultCommissionRate(
            prefill?.type ?? TRANSACTION_TYPE.SALE,
          ),
          agentSharePercent: DEFAULT_AGENT_SHARE,
          signedAt: new Date().toISOString().slice(0, 10),
          ...prefill,
        },
  })

  /** Register options for an optional number input: blank → `undefined`. */
  const numberField = {
    setValueAs: (v: unknown) =>
      v === '' || v == null ? undefined : Number(toLatinDigits(String(v))),
  }

  const type = watch('type')
  // Rent-like deals (اجاره و رهن کامل) show deposit/rent fields. Full mortgage
  // has no monthly rent, but the field stays visible (left empty / zero).
  const isRent = type !== TRANSACTION_TYPE.SALE
  const isFullMortgage = type === TRANSACTION_TYPE.FULL_MORTGAGE

  // Property picker must stay in sync with the property bank: only files that
  // are currently ACTIVE (فعال) and whose listing matches the deal type
  // (a sale contract never offers rent files and vice-versa). When editing an
  // existing contract, keep its already-linked file visible even if it is no
  // longer active (it was reserved/sold by this very contract).
  const availableProperties = useMemo(() => {
    const matches = properties.filter(
      (p) => p.status === LISTING_STATUS.ACTIVE && p.transactionType === type,
    )
    // Keep the contract's linked file visible even if it's no longer active —
    // but only while it still matches the selected deal type. Switching the type
    // drops it (and the effect below clears the selection), so a sale contract
    // can never keep a rent file and vice-versa.
    if (contract && !matches.some((p) => p.id === contract.propertyId)) {
      const current = properties.find(
        (p) => p.id === contract.propertyId && p.transactionType === type,
      )
      if (current) return [current, ...matches]
    }
    return matches
  }, [properties, type, contract])

  // If the deal type switches and the selected file no longer qualifies, clear
  // it so a mismatched property can never be submitted.
  const propertyId = watch('propertyId')
  useEffect(() => {
    if (propertyId && !availableProperties.some((p) => p.id === propertyId)) {
      setValue('propertyId', '', { shouldValidate: false })
    }
  }, [availableProperties, propertyId, setValue])

  // Live commission preview from the current (possibly string) field values.
  const preview = computeCommission({
    type,
    price: Number(watch('price')) || 0,
    deposit: Number(watch('deposit')) || 0,
    rent: Number(watch('rent')) || 0,
    commissionRate: Number(watch('commissionRate')) || 0,
    agentSharePercent: Number(watch('agentSharePercent')) || 0,
  })

  const amountHint = (raw: unknown): string => {
    const n = Number(raw)
    return Number.isFinite(n) && n > 0 ? formatPriceUnit(n, i18n.language) : ''
  }

  const onSubmit = handleSubmit(async (values) => {
    // Non-admins (and everyone filing through the sales funnel) can only ever
    // submit drafts, regardless of any seeded value.
    const payload = canSetStatus
      ? values
      : { ...values, status: CONTRACT_STATUS.DRAFT }
    try {
      if (isEdit && contract) {
        await update.mutateAsync({ id: contract.id, payload })
      } else {
        const created = await create.mutateAsync(payload)
        onCreated?.(created)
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t('fields.date')} error={errors.signedAt?.message}>
                <Controller
                  control={control}
                  name="signedAt"
                  render={({ field }) => (
                    <DateField
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.signedAt)}
                    />
                  )}
                />
              </Field>

              <Field label={t('fields.type')} error={errors.type?.message}>
                <Select {...register('type')}>
                  {Object.values(TRANSACTION_TYPE).map((tp) => (
                    <option key={tp} value={tp}>
                      {t(`transactionType.${tp}`, { ns: 'properties' })}
                    </option>
                  ))}
                </Select>
              </Field>

              {/* Status is the system manager's call; others (and everyone in
                  the sales funnel) always file drafts. */}
              {canSetStatus && (
                <Field label={t('fields.status')} error={errors.status?.message}>
                  <Select {...register('status')}>
                    {Object.values(CONTRACT_STATUS).map((s) => (
                      <option key={s} value={s}>
                        {t(`status.${s}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              <Field
                label={t('fields.property')}
                error={errors.propertyId?.message}
              >
                <Controller
                  control={control}
                  name="propertyId"
                  render={({ field }) => (
                    <PropertyCombobox
                      properties={availableProperties}
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.propertyId)}
                    />
                  )}
                />
              </Field>

              <Field
                label={t('fields.agent')}
                error={errors.agentId?.message}
              >
                <Select {...register('agentId')}>
                  <option value="">—</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} —{' '}
                      {seniorIds.has(a.id)
                        ? t('roles.senior', { ns: 'users' })
                        : t('roles.agent', { ns: 'users' })}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {t('parties.seller')} / {t('parties.buyer')}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('parties.seller')}
                </p>
                <Field
                  label={t('parties.name')}
                  error={errors.seller?.name?.message}
                >
                  <Input {...register('seller.name')} />
                </Field>
                <Field
                  label={t('parties.nationalId')}
                  error={errors.seller?.nationalId?.message}
                >
                  <Input
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    className="text-start"
                    {...register('seller.nationalId')}
                  />
                </Field>
                <Field
                  label={t('parties.phone')}
                  error={errors.seller?.phone?.message}
                >
                  <Input
                    dir="ltr"
                    className="text-start"
                    {...register('seller.phone', {
                      setValueAs: (v) => toLatinDigits(String(v ?? '')).trim(),
                    })}
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('parties.buyer')}
                </p>
                <Field
                  label={t('parties.name')}
                  error={errors.buyer?.name?.message}
                >
                  <Input {...register('buyer.name')} />
                </Field>
                <Field
                  label={t('parties.nationalId')}
                  error={errors.buyer?.nationalId?.message}
                >
                  <Input
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    className="text-start"
                    {...register('buyer.nationalId')}
                  />
                </Field>
                <Field
                  label={t('parties.phone')}
                  error={errors.buyer?.phone?.message}
                >
                  <Input
                    dir="ltr"
                    className="text-start"
                    {...register('buyer.phone', {
                      setValueAs: (v) => toLatinDigits(String(v ?? '')).trim(),
                    })}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {t('form.financialSection')}
            </h3>

            {isRent ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={t('fields.deposit')} error={errors.deposit?.message}>
                  <Input
                    type="number"
                    inputMode="numeric"
                    {...register('deposit', numberField)}
                  />
                  {amountHint(watch('deposit')) && (
                    <p className="text-xs text-muted-foreground">
                      {amountHint(watch('deposit'))}
                    </p>
                  )}
                </Field>
                {!isFullMortgage && (
                  <Field label={t('fields.rent')} error={errors.rent?.message}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      {...register('rent', numberField)}
                    />
                    {amountHint(watch('rent')) && (
                      <p className="text-xs text-muted-foreground">
                        {amountHint(watch('rent'))}
                      </p>
                    )}
                  </Field>
                )}
              </div>
            ) : (
              <Field label={t('fields.price')} error={errors.price?.message}>
                <Input
                  type="number"
                  inputMode="numeric"
                  {...register('price', numberField)}
                />
                {amountHint(watch('price')) && (
                  <p className="text-xs text-muted-foreground">
                    {amountHint(watch('price'))}
                  </p>
                )}
              </Field>
            )}

            {/* Commission rate + advisor share are editable only by the system
                manager; for others they stay at the agency default tariff. */}
            {isAdmin && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label={t('fields.commissionRate')}
                  error={errors.commissionRate?.message}
                >
                  <Controller
                    control={control}
                    name="commissionRate"
                    render={({ field }) => (
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        dir="ltr"
                        className="text-start"
                        value={field.value == null ? '' : Number(field.value) * 100}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === ''
                              ? 0
                              : Number(toLatinDigits(e.target.value)) / 100,
                          )
                        }
                      />
                    )}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t('commission.perSideHint')}
                  </p>
                </Field>

                <Field
                  label={t('fields.agentShare')}
                  error={errors.agentSharePercent?.message}
                >
                  <Controller
                    control={control}
                    name="agentSharePercent"
                    render={({ field }) => (
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="1"
                        dir="ltr"
                        className="text-start"
                        value={field.value == null ? '' : Number(field.value) * 100}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === ''
                              ? 0
                              : Number(toLatinDigits(e.target.value)) / 100,
                          )
                        }
                      />
                    )}
                  />
                </Field>
              </div>
            )}

            <CommissionSummary breakdown={preview} />

            <Field label={t('fields.note')} error={errors.note?.message}>
              <Textarea {...register('note')} />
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
