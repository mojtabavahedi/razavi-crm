import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  ArrowLeft,
  Loader2,
  Pencil,
  Plus,
  Phone,
  Mail,
  CalendarClock,
  UserRound,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { cn } from '@/shared/utils/cn'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { formatPrice, formatPriceUnit } from '@/shared/utils/formatters'
import { toPersianDigits } from '@/shared/utils/persian'
import { useCustomer, useCustomerHistory } from './hooks/useCustomers'
import { StageBadge } from './components/StageBadge'
import { CustomerForm } from './components/CustomerForm'
import { InteractionForm } from './components/InteractionForm'
import { InteractionTimeline } from './components/InteractionTimeline'
import { SmsArchive } from './components/SmsArchive'
import { SmartMatches } from './components/SmartMatches'
import type { Customer } from './types/customer.types'

type Tab = 'interactions' | 'sms' | 'matches'
const TABS: Tab[] = ['interactions', 'sms', 'matches']

/** A range like "۳ میلیارد تا ۵ میلیارد تومان"; falls back to a one-sided bound. */
function useRangeText() {
  const { i18n } = useTranslation()
  const lang = i18n.language
  return (min?: number, max?: number, unit?: string): string => {
    const fmt = (n: number) =>
      unit ? `${lang === 'fa' ? toPersianDigits(n) : n} ${unit}` : formatPriceUnit(n, lang)
    if (min && max) return `${fmt(min)} – ${fmt(max)}`
    if (min) return `≥ ${fmt(min)}`
    if (max) return `≤ ${fmt(max)}`
    return '—'
  }
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function RequirementCard({ customer }: { customer: Customer }) {
  const { t } = useTranslation(['customers', 'properties'])
  const rangeText = useRangeText()
  const r = customer.requirement
  const areaUnit = t('display.areaUnit', { ns: 'properties' })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('profile.requirementInfo')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">
            {t('fields.transactionType')}
          </span>
          <span className="font-medium">
            {r.transactionType
              ? t(`transactionType.${r.transactionType}`, { ns: 'properties' })
              : t('profile.anyType')}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t('fields.propertyType')}</span>
          <span className="font-medium">
            {r.propertyType
              ? t(`types.${r.propertyType}`, { ns: 'properties' })
              : t('profile.anyType')}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t('fields.regions')}</span>
          <span className="font-medium text-end">
            {r.regions.length > 0 ? r.regions.join('، ') : t('profile.anyRegion')}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t('profile.budgetRange')}</span>
          <span className="font-medium">{rangeText(r.budgetMin, r.budgetMax)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t('profile.areaRange')}</span>
          <span className="font-medium">
            {rangeText(r.minArea, r.maxArea, areaUnit)}
          </span>
        </div>
        {r.minRooms != null && (
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">{t('fields.minRooms')}</span>
            <span className="font-medium">
              {t('profile.minRooms', { count: r.minRooms })}
            </span>
          </div>
        )}
        {r.note && (
          <p className="border-t pt-2 text-muted-foreground">{r.note}</p>
        )}
      </CardContent>
    </Card>
  )
}

export default function CustomerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation(['customers', 'properties', 'contracts'])
  const { formatDate } = useDateFormat()
  const { data: customer, isLoading, isError } = useCustomer(id)

  const { data: history } = useCustomerHistory(customer?.phone)

  const [tab, setTab] = useState<Tab>('interactions')
  const [editOpen, setEditOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRight : ArrowLeft

  if (isLoading) {
    return (
      <div className="flex justify-center py-20 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (isError || !customer) {
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="text-muted-foreground">
          {t('states.error', { ns: 'common' })}
        </p>
        <Button variant="outline" onClick={() => navigate('/customers')}>
          {t('profile.back')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <BackIcon className="h-4 w-4" />
            {t('profile.back')}
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {customer.fullName}
            </h1>
            <StageBadge stage={customer.stage} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            {t('profile.edit')}
          </Button>
          <Button onClick={() => setLogOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('interactions.log')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t('profile.contactInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <DetailRow
                icon={Phone}
                label={t('fields.phone')}
                value={<span dir="ltr">{customer.phone}</span>}
              />
              {customer.email && (
                <DetailRow
                  icon={Mail}
                  label={t('fields.email')}
                  value={<span dir="ltr">{customer.email}</span>}
                />
              )}
              <DetailRow
                icon={UserRound}
                label={t('profile.assignedAgent')}
                value={customer.assignedAgentName}
              />
              <DetailRow
                icon={Plus}
                label={t('profile.source')}
                value={t(`sources.${customer.source}`)}
              />
              <DetailRow
                icon={CalendarClock}
                label={t('profile.createdAt')}
                value={formatDate(customer.createdAt)}
              />
              <DetailRow
                icon={CalendarClock}
                label={t('profile.lastContact')}
                value={
                  customer.lastContactAt
                    ? formatDate(customer.lastContactAt)
                    : t('profile.noLastContact')
                }
              />
            </CardContent>
          </Card>

          {(customer.pastDealsCount != null ||
            customer.referrerName ||
            customer.residence ||
            customer.job) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t('profile.historyInfo')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {customer.job && (
                  <DetailRow
                    icon={UserRound}
                    label={t('fields.job')}
                    value={customer.job}
                  />
                )}
                {customer.pastDealsCount != null && (
                  <DetailRow
                    icon={CalendarClock}
                    label={t('fields.pastDealsCount')}
                    value={
                      i18n.language === 'fa'
                        ? toPersianDigits(customer.pastDealsCount)
                        : customer.pastDealsCount
                    }
                  />
                )}
                {customer.referrerName && (
                  <DetailRow
                    icon={UserRound}
                    label={t('fields.referrerName')}
                    value={customer.referrerName}
                  />
                )}
                {customer.residence && (
                  <DetailRow
                    icon={Phone}
                    label={t('fields.residence')}
                    value={customer.residence}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {history && history.deals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t('form.pastDealsTitle')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {history.deals.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0 last:pb-0"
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
                      {formatPrice(d.value, i18n.language)}{' '}
                      {t('toman', { ns: 'contracts' })}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <RequirementCard customer={customer} />
        </div>

        <div className="lg:col-span-2">
          <div className="mb-4 flex gap-1 border-b">
            {TABS.map((tabKey) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setTab(tabKey)}
                className={cn(
                  'border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                  tab === tabKey
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t(`profile.tabs.${tabKey}`)}
              </button>
            ))}
          </div>

          {tab === 'interactions' && (
            <InteractionTimeline customerId={customer.id} />
          )}
          {tab === 'sms' && <SmsArchive customerId={customer.id} />}
          {tab === 'matches' && (
            <SmartMatches requirement={customer.requirement} />
          )}
        </div>
      </div>

      <CustomerForm
        key={customer.id}
        open={editOpen}
        onOpenChange={setEditOpen}
        customer={customer}
      />
      <InteractionForm
        open={logOpen}
        onOpenChange={setLogOpen}
        customer={customer}
      />
    </div>
  )
}
