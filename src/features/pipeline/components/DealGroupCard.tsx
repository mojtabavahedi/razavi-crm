import { useTranslation } from 'react-i18next'
import { Home, MapPin, UserRound, Phone, Users } from 'lucide-react'
import { Card } from '@/shared/components/ui/card'
import { Badge } from '@/shared/components/ui/badge'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toPersianDigits } from '@/shared/utils/persian'
import {
  LISTING_STATUS,
  PIPELINE_STAGE,
  isRentLikeTransaction,
} from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Property } from '@/features/properties/types/property.types'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { CustomerStageRow } from './CustomerStageRow'

interface DealGroupCardProps {
  /** The property file all these customers are pursuing (undefined = no file). */
  property?: Property
  customers: Customer[]
  approvalsByCustomer: Map<string, ContractApproval>
  onViewApproval: (approval: ContractApproval) => void
  onAdvance: (customer: Customer) => void
  onDelete: (customer: Customer) => void
}

const statusVariant: Record<string, 'success' | 'warning' | 'muted' | 'outline'> = {
  [LISTING_STATUS.ACTIVE]: 'outline',
  [LISTING_STATUS.RESERVED]: 'warning',
  [LISTING_STATUS.SOLD]: 'success',
  [LISTING_STATUS.ARCHIVED]: 'muted',
}

/** A property file with every customer pursuing it grouped beneath it. This is
 *  the core of the redesigned «فرایند فروش» (#2/#4): instead of scattering each
 *  competing customer across Kanban columns, one ملک is a single card and its
 *  customers are neat rows — readable even when many chase the same file. */
export function DealGroupCard({
  property,
  customers,
  approvalsByCustomer,
  onViewApproval,
  onAdvance,
  onDelete,
}: DealGroupCardProps) {
  const { t, i18n } = useTranslation(['pipeline', 'properties'])
  const lang = i18n.language
  const count =
    lang === 'fa' ? toPersianDigits(customers.length) : customers.length

  const amount = property
    ? isRentLikeTransaction(property.transactionType)
      ? property.deposit
      : property.price
    : undefined

  // Owner contact is revealed once the file is allocated to whoever is working
  // it — i.e. at least one customer in this group is no longer «در انتظار تخصیص».
  const showOwner =
    Boolean(property?.ownerName) &&
    customers.some((c) => !c.matchedPending)

  return (
    <Card className="overflow-hidden">
      {/* File header */}
      <div className="flex flex-col gap-3 border-b bg-muted/30 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Home className="h-4 w-4 shrink-0 text-primary" />
            <h2 className="font-semibold leading-tight">
              {property
                ? `${property.code} — ${property.title}`
                : t('noFileGroup')}
            </h2>
          </div>
          {property && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {t(`transactionType.${property.transactionType}`, {
                  ns: 'properties',
                })}
              </Badge>
              <Badge variant={statusVariant[property.status] ?? 'outline'}>
                {t(`status.${property.status}`, { ns: 'properties' })}
              </Badge>
              {amount ? (
                <span className="text-sm text-muted-foreground" dir="ltr">
                  {formatPriceUnit(amount, lang)}
                </span>
              ) : null}
            </div>
          )}
          {property && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {property.region}
            </p>
          )}
          {showOwner && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                {t('owner.name', { ns: 'properties' })}: {property!.ownerName}
              </span>
              {property!.ownerPhone && (
                <span className="flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  {property!.ownerPhone}
                </span>
              )}
            </div>
          )}
        </div>

        <Badge variant="default" className="shrink-0 gap-1.5 self-start">
          <Users className="h-3.5 w-3.5" />
          {t('competingCustomers', { count: customers.length, display: count })}
        </Badge>
      </div>

      {/* Competing customers */}
      <div className="space-y-2 p-3">
        {customers.map((customer) => (
          <CustomerStageRow
            key={customer.id}
            customer={customer}
            approval={approvalsByCustomer.get(customer.id)}
            onViewApproval={onViewApproval}
            onAdvance={onAdvance}
            onDelete={
              customer.stage === PIPELINE_STAGE.CONTRACT ? undefined : onDelete
            }
          />
        ))}
      </div>
    </Card>
  )
}
