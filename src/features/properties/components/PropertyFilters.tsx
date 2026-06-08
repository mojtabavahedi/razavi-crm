import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import {
  DOCUMENT_STATUS,
  PROPERTY_TYPE,
  TRANSACTION_TYPE,
  type DocumentStatus,
  type PropertyType,
  type TransactionType,
} from '@/types/enums'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { REGIONS } from '../constants'
import type { PropertyFilters as Filters } from '../types/property.types'

interface PropertyFiltersProps {
  value: Filters
  onChange: (next: Filters) => void
}

interface AmountRangeProps {
  label: string
  fromLabel: string
  toLabel: string
  min?: number
  max?: number
  onMin: (value?: number) => void
  onMax: (value?: number) => void
  lang: string
}

/** A min/max currency range with a live "از ۳ میلیارد تومان تا ۵ میلیارد تومان"
 *  hint under the inputs. Defined at module scope so it isn't remounted on every
 *  parent render (which would drop input focus while typing). */
function AmountRange({
  label,
  fromLabel,
  toLabel,
  min,
  max,
  onMin,
  onMax,
  lang,
}: AmountRangeProps) {
  const num = (v: string): number | undefined =>
    v === '' ? undefined : Number(v)

  const hintParts: string[] = []
  if (min != null) hintParts.push(`${fromLabel} ${formatPriceUnit(min, lang)}`)
  if (max != null) hintParts.push(`${toLabel} ${formatPriceUnit(max, lang)}`)

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          type="number"
          inputMode="numeric"
          placeholder={fromLabel}
          value={min ?? ''}
          onChange={(e) => onMin(num(e.target.value))}
        />
        <Input
          type="number"
          inputMode="numeric"
          placeholder={toLabel}
          value={max ?? ''}
          onChange={(e) => onMax(num(e.target.value))}
        />
      </div>
      {hintParts.length > 0 && (
        <p className="text-xs text-muted-foreground">{hintParts.join(' ')}</p>
      )}
    </div>
  )
}

export function PropertyFilters({ value, onChange }: PropertyFiltersProps) {
  const { t, i18n } = useTranslation('properties')

  const set = (patch: Partial<Filters>) =>
    onChange({ ...value, ...patch, page: 1 })

  const num = (v: string): number | undefined =>
    v === '' ? undefined : Number(v)

  const isSale = value.transactionType === TRANSACTION_TYPE.SALE
  const isRent = Boolean(
    value.transactionType && value.transactionType !== TRANSACTION_TYPE.SALE,
  )
  const isAll = !value.transactionType

  /** Switching transaction type clears the amount ranges, since each mode
   *  filters on different amount fields (price / rent / deposit / combined). */
  const setTransactionType = (transactionType?: TransactionType) =>
    onChange({
      ...value,
      transactionType,
      minPrice: undefined,
      maxPrice: undefined,
      minAmount: undefined,
      maxAmount: undefined,
      minDeposit: undefined,
      maxDeposit: undefined,
      minRent: undefined,
      maxRent: undefined,
      page: 1,
    })

  const hasFilters =
    Boolean(value.search) ||
    value.minPrice != null ||
    value.maxPrice != null ||
    value.minAmount != null ||
    value.maxAmount != null ||
    value.minDeposit != null ||
    value.maxDeposit != null ||
    value.minRent != null ||
    value.maxRent != null ||
    value.minArea != null ||
    value.maxArea != null ||
    Boolean(value.region) ||
    Boolean(value.propertyType) ||
    Boolean(value.documentStatus) ||
    Boolean(value.transactionType)

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-9"
            placeholder={t('filters.search')}
            value={value.search ?? ''}
            onChange={(e) => set({ search: e.target.value || undefined })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t('fields.type')}</Label>
            <Select
              value={value.propertyType ?? ''}
              onChange={(e) =>
                set({
                  propertyType:
                    (e.target.value as PropertyType) || undefined,
                })
              }
            >
              <option value="">{t('filters.allTypes')}</option>
              {Object.values(PROPERTY_TYPE).map((tp) => (
                <option key={tp} value={tp}>
                  {t(`types.${tp}`)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.documentStatus')}</Label>
            <Select
              value={value.documentStatus ?? ''}
              onChange={(e) =>
                set({
                  documentStatus:
                    (e.target.value as DocumentStatus) || undefined,
                })
              }
            >
              <option value="">{t('filters.allDocuments')}</option>
              {Object.values(DOCUMENT_STATUS).map((d) => (
                <option key={d} value={d}>
                  {t(`documentStatus.${d}`)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.region')}</Label>
            <Select
              value={value.region ?? ''}
              onChange={(e) => set({ region: e.target.value || undefined })}
            >
              <option value="">{t('filters.allRegions')}</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.transactionType')}</Label>
            <Select
              value={value.transactionType ?? ''}
              onChange={(e) =>
                setTransactionType(
                  (e.target.value as TransactionType) || undefined,
                )
              }
            >
              <option value="">{t('filters.allTransactions')}</option>
              {Object.values(TRANSACTION_TYPE).map((tr) => (
                <option key={tr} value={tr}>
                  {t(`transactionType.${tr}`)}
                </option>
              ))}
            </Select>
          </div>

          {isSale && (
            <AmountRange
              label={t('filters.priceRange')}
              fromLabel={t('filters.min')}
              toLabel={t('filters.max')}
              lang={i18n.language}
              min={value.minPrice}
              max={value.maxPrice}
              onMin={(v) => set({ minPrice: v })}
              onMax={(v) => set({ maxPrice: v })}
            />
          )}

          {isRent && (
            <>
              <AmountRange
                label={t('filters.depositRange')}
                fromLabel={t('filters.min')}
                toLabel={t('filters.max')}
                lang={i18n.language}
                min={value.minDeposit}
                max={value.maxDeposit}
                onMin={(v) => set({ minDeposit: v })}
                onMax={(v) => set({ maxDeposit: v })}
              />

              <AmountRange
                label={t('filters.rentRange')}
                fromLabel={t('filters.min')}
                toLabel={t('filters.max')}
                lang={i18n.language}
                min={value.minRent}
                max={value.maxRent}
                onMin={(v) => set({ minRent: v })}
                onMax={(v) => set({ maxRent: v })}
              />
            </>
          )}

          {isAll && (
            <>
              <AmountRange
                label={t('filters.saleRentRange')}
                fromLabel={t('filters.min')}
                toLabel={t('filters.max')}
                lang={i18n.language}
                min={value.minAmount}
                max={value.maxAmount}
                onMin={(v) => set({ minAmount: v })}
                onMax={(v) => set({ maxAmount: v })}
              />

              <AmountRange
                label={t('filters.depositRange')}
                fromLabel={t('filters.min')}
                toLabel={t('filters.max')}
                lang={i18n.language}
                min={value.minDeposit}
                max={value.maxDeposit}
                onMin={(v) => set({ minDeposit: v })}
                onMax={(v) => set({ maxDeposit: v })}
              />
            </>
          )}

          <div className="space-y-1.5">
            <Label>{t('filters.areaRange')}</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                inputMode="numeric"
                placeholder={t('filters.min')}
                value={value.minArea ?? ''}
                onChange={(e) => set({ minArea: num(e.target.value) })}
              />
              <Input
                type="number"
                inputMode="numeric"
                placeholder={t('filters.max')}
                value={value.maxArea ?? ''}
                onChange={(e) => set({ maxArea: num(e.target.value) })}
              />
            </div>
          </div>

          {hasFilters && (
            <div className="flex items-end">
              <Button
                variant="ghost"
                onClick={() => onChange({ page: 1 })}
                className="text-muted-foreground"
              >
                <X className="h-4 w-4" />
                {t('filters.reset')}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
