import { useMemo, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Loader2, ImagePlus, X } from 'lucide-react'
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
  DOCUMENT_STATUS,
  LISTING_STATUS,
  PROPERTY_TYPE,
  TRANSACTION_TYPE,
} from '@/types/enums'
import {
  createPropertySchema,
  type PropertyFormValues,
  type PropertyPayload,
} from '../schemas/property.schema'
import { usePropertyMutation } from '../hooks/usePropertyMutation'
import { REGIONS } from '../constants'
import { PropertyMap, reverseGeocode } from './PropertyMap'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toLatinDigits } from '@/shared/utils/persian'
import type { GeoPoint, Property } from '../types/property.types'

interface PropertyFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When provided, the form edits this property; otherwise it creates. */
  property?: Property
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

export function PropertyForm({ open, onOpenChange, property }: PropertyFormProps) {
  const { t, i18n } = useTranslation(['properties', 'common'])
  const { t: tCommon } = useTranslation('common')
  const { create, update } = usePropertyMutation()
  const isEdit = Boolean(property)
  const [resolvingAddress, setResolvingAddress] = useState(false)

  const schema = useMemo(() => createPropertySchema(tCommon), [tCommon])

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PropertyFormValues, unknown, PropertyPayload>({
    resolver: zodResolver(schema),
    defaultValues: property
      ? {
          title: property.title,
          description: property.description,
          imageUrl: property.imageUrl,
          ownerName: property.ownerName,
          ownerPhone: property.ownerPhone,
          price: property.price,
          deposit: property.deposit,
          rent: property.rent,
          area: property.area,
          rooms: property.rooms,
          propertyType: property.propertyType,
          documentStatus: property.documentStatus,
          transactionType: property.transactionType,
          status: property.status,
          region: property.region,
          address: property.address,
          location: property.location,
        }
      : {
          status: LISTING_STATUS.ACTIVE,
          rooms: 0,
        },
  })

  const transactionType = watch('transactionType')
  const isRent = Boolean(
    transactionType && transactionType !== TRANSACTION_TYPE.SALE,
  )

  /** Live "۳ میلیارد تومان" hint shown under the amount inputs as the user types. */
  const amountHint = (raw: unknown): string => {
    // Normalize Persian/Arabic digits first so the hint also shows while typing
    // with a Persian keyboard (#4).
    const n = Number(toLatinDigits(String(raw ?? '')))
    return Number.isFinite(n) && n > 0 ? formatPriceUnit(n, i18n.language) : ''
  }

  // Register options for numeric inputs: normalize Persian/Arabic digits to Latin
  // at the register layer so a Persian keyboard works and Zod can coerce (#4).
  const numField = {
    setValueAs: (v: unknown) => toLatinDigits(String(v ?? '')),
  }

  /** Read a chosen image file into a data URL so it can be stored on the file
   *  and previewed immediately (no backend upload endpoint yet). */
  const readImage = (
    file: File | undefined,
    onChange: (value: string | undefined) => void,
  ) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onChange(reader.result as string)
    reader.readAsDataURL(file)
  }

  /** When the user picks a point on the map, reverse-geocode it and fill the
   *  address field automatically (the value stays editable). */
  const handleLocationChange = async (point: GeoPoint) => {
    setResolvingAddress(true)
    try {
      const address = await reverseGeocode(point, i18n.language)
      if (address) {
        setValue('address', address, {
          shouldValidate: true,
          shouldDirty: true,
        })
      }
    } finally {
      setResolvingAddress(false)
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isEdit && property) {
        await update.mutateAsync({ id: property.id, payload: values })
      } else {
        await create.mutateAsync(values)
      }
      onOpenChange(false)
    } catch {
      // The error toast is raised by the mutation; keep the dialog open so the
      // user can review and retry.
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

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('fields.title')} error={errors.title?.message}>
            <Input {...register('title')} />
          </Field>

          <div className="space-y-1.5">
            <Label>{t('fields.image')}</Label>
            <Controller
              control={control}
              name="imageUrl"
              render={({ field }) => (
                <div className="space-y-2">
                  {field.value ? (
                    <div className="relative h-40 w-full overflow-hidden rounded-lg border">
                      <img
                        src={field.value}
                        alt={t('fields.image')}
                        className="h-full w-full object-cover"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="absolute end-2 top-2 h-8 w-8"
                        onClick={() => field.onChange(undefined)}
                        aria-label={t('form.removeImage')}
                        title={t('form.removeImage')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex h-40 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground hover:bg-muted/40">
                      <ImagePlus className="h-6 w-6" />
                      {t('form.uploadImage')}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          readImage(e.target.files?.[0], field.onChange)
                        }
                      />
                    </label>
                  )}
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('fields.type')} error={errors.propertyType?.message}>
              <Select {...register('propertyType')}>
                <option value="">—</option>
                {Object.values(PROPERTY_TYPE).map((tp) => (
                  <option key={tp} value={tp}>
                    {t(`types.${tp}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={t('fields.transactionType')}
              error={errors.transactionType?.message}
            >
              <Select {...register('transactionType')}>
                <option value="">—</option>
                {Object.values(TRANSACTION_TYPE).map((tr) => (
                  <option key={tr} value={tr}>
                    {t(`transactionType.${tr}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={t('fields.documentStatus')}
              error={errors.documentStatus?.message}
            >
              <Select {...register('documentStatus')}>
                <option value="">—</option>
                {Object.values(DOCUMENT_STATUS).map((d) => (
                  <option key={d} value={d}>
                    {t(`documentStatus.${d}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('fields.status')} error={errors.status?.message}>
              <Select {...register('status')}>
                {Object.values(LISTING_STATUS).map((s) => (
                  <option key={s} value={s}>
                    {t(`status.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>

            {isRent ? (
              <>
                <Field
                  label={t('fields.deposit')}
                  error={errors.deposit?.message}
                >
                  <Input
                    inputMode="numeric"
                    {...register('deposit', numField)}
                  />
                  {amountHint(watch('deposit')) && (
                    <p className="text-xs text-muted-foreground">
                      {amountHint(watch('deposit'))}
                    </p>
                  )}
                </Field>

                <Field label={t('fields.rent')} error={errors.rent?.message}>
                  <Input
                    inputMode="numeric"
                    {...register('rent', numField)}
                  />
                  {amountHint(watch('rent')) && (
                    <p className="text-xs text-muted-foreground">
                      {amountHint(watch('rent'))}
                    </p>
                  )}
                </Field>
              </>
            ) : (
              <Field label={t('fields.price')} error={errors.price?.message}>
                <Input
                  inputMode="numeric"
                  {...register('price', numField)}
                />
                {amountHint(watch('price')) && (
                  <p className="text-xs text-muted-foreground">
                    {amountHint(watch('price'))}
                  </p>
                )}
              </Field>
            )}

            <Field label={t('fields.area')} error={errors.area?.message}>
              <Input inputMode="numeric" {...register('area', numField)} />
            </Field>

            <Field label={t('fields.rooms')} error={errors.rooms?.message}>
              <Input inputMode="numeric" {...register('rooms', numField)} />
            </Field>

            <Field label={t('fields.region')} error={errors.region?.message}>
              <Select {...register('region')}>
                <option value="">—</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t('fields.address')} error={errors.address?.message}>
            <Input {...register('address')} />
            {resolvingAddress && (
              <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t('form.resolvingAddress')}
              </p>
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('owner.name')}>
              <Input {...register('ownerName')} />
            </Field>
            <Field label={t('owner.phone')}>
              <Input
                type="tel"
                inputMode="tel"
                dir="ltr"
                className="text-start"
                {...register('ownerPhone')}
              />
            </Field>
          </div>

          <Field label={t('fields.description')}>
            <Textarea {...register('description')} />
          </Field>

          <div className="space-y-1.5">
            <Label>{t('fields.location')}</Label>
            <p className="text-xs text-muted-foreground">{t('form.mapHint')}</p>
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <PropertyMap
                  className="h-64 w-full overflow-hidden rounded-lg border"
                  value={field.value}
                  onChange={(point) => {
                    field.onChange(point)
                    void handleLocationChange(point)
                  }}
                />
              )}
            />
          </div>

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
