import { useTranslation } from 'react-i18next'
import {
  MapPin,
  Maximize,
  BedDouble,
  Pencil,
  Trash2,
  UserPlus,
  UserRound,
  Phone,
  Lock,
  Send,
} from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toPersianDigits } from '@/shared/utils/persian'
import { LISTING_STATUS, TRANSACTION_TYPE } from '@/types/enums'
import type { Property } from '../types/property.types'

const statusVariant: Record<string, BadgeProps['variant']> = {
  [LISTING_STATUS.ACTIVE]: 'success',
  [LISTING_STATUS.RESERVED]: 'warning',
  [LISTING_STATUS.SOLD]: 'destructive',
  [LISTING_STATUS.ARCHIVED]: 'muted',
}

interface PropertyCardProps {
  property: Property
  onEdit?: (property: Property) => void
  onDelete?: (property: Property) => void
  /** Allocate the file to an advisor (تخصیص فایل). Shown when provided. */
  onAssign?: (property: Property) => void
  /** Name of the advisor the file is currently allocated to, if any. */
  ownerName?: string
  /** Whether to reveal the owner's (مالک) contact details — only true once the
   *  file is allocated to the viewer (or they have full access). */
  canSeeOwner?: boolean
  /** A plain advisor's "request allocation" action (تیکت تخصیص). Shown when
   *  provided (file not yet allocated to them). */
  onRequestAssign?: (property: Property) => void
  /** True when the viewer already has an open assignment request for this file. */
  assignmentPending?: boolean
}

export function PropertyCard({
  property,
  onEdit,
  onDelete,
  onAssign,
  ownerName,
  canSeeOwner = false,
  onRequestAssign,
  assignmentPending = false,
}: PropertyCardProps) {
  const { t, i18n } = useTranslation(['properties', 'common'])
  const fa = i18n.language === 'fa'
  const num = (n: number) => (fa ? toPersianDigits(n) : String(n))

  return (
    <Card className="overflow-hidden">
      {property.imageUrl ? (
        <div className="relative h-32 bg-muted/60">
          <img
            src={property.imageUrl}
            alt={property.title}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-1 end-1 rounded bg-background/80 px-1.5 py-0.5 text-xs text-muted-foreground">
            {property.code}
          </span>
        </div>
      ) : (
        <div className="flex h-32 items-center justify-center bg-muted/60 text-muted-foreground">
          <span className="text-xs">{property.code}</span>
        </div>
      )}
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold">{property.title}</h3>
          <Badge variant={statusVariant[property.status]}>
            {t(`status.${property.status}`)}
          </Badge>
        </div>

        {property.transactionType !== TRANSACTION_TYPE.SALE ? (
          <div className="space-y-0.5">
            <p className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {t('display.deposit')}
              </span>
              <span className="text-base font-bold text-primary">
                {property.deposit
                  ? formatPriceUnit(property.deposit, i18n.language)
                  : '—'}
              </span>
            </p>
            <p className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {t('display.rent')}
              </span>
              <span className="text-base font-bold text-primary">
                {property.rent
                  ? formatPriceUnit(property.rent, i18n.language)
                  : '—'}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-lg font-bold text-primary">
            {property.price ? formatPriceUnit(property.price, i18n.language) : '—'}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Maximize className="h-4 w-4" />
            {num(property.area)} {t('display.areaUnit')}
          </span>
          {property.rooms > 0 && (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-4 w-4" />
              {t('rooms', { count: property.rooms })}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            {property.region}
          </span>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound className="h-3.5 w-3.5 shrink-0" />
          <span>
            {ownerName
              ? t('assign.ownerLabel', { name: ownerName })
              : t('assign.unassigned')}
          </span>
        </p>

        {/* Owner (مالک) contact — visible only after the file is allocated to
            the viewer, otherwise a locked placeholder (requirement #7). */}
        {(property.ownerName || property.ownerPhone) &&
          (canSeeOwner ? (
            <div className="space-y-0.5 rounded-md bg-muted/50 p-2 text-xs">
              {property.ownerName && (
                <p className="flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  {t('owner.name')}: {property.ownerName}
                </p>
              )}
              {property.ownerPhone && (
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  {property.ownerPhone}
                </p>
              )}
            </div>
          ) : (
            <p className="flex items-center gap-1.5 rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              {t('owner.locked')}
            </p>
          ))}

        {onRequestAssign && (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            disabled={assignmentPending}
            onClick={() => onRequestAssign(property)}
          >
            <Send className="h-4 w-4" />
            {assignmentPending
              ? t('assignRequest.pending')
              : t('assignRequest.request')}
          </Button>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="flex gap-1">
            <Badge variant="outline">{t(`types.${property.propertyType}`)}</Badge>
            <Badge variant="secondary">
              {t(`documentStatus.${property.documentStatus}`)}
            </Badge>
          </div>
          {(onEdit || onDelete || onAssign) && (
            <div className="flex gap-1">
              {onAssign && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onAssign(property)}
                  aria-label={t('assign.title')}
                  title={t('assign.title')}
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
              )}
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onEdit(property)}
                  aria-label={t('editProperty')}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => onDelete(property)}
                  aria-label={t('actions.delete', { ns: 'common' })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
