import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import {
  Phone,
  UserRound,
  GripVertical,
  Eye,
  Trash2,
  Home,
  Lock,
} from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { Badge } from '@/shared/components/ui/badge'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Property } from '@/features/properties/types/property.types'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { ApprovalStatusBadge } from '@/features/approvals/components/ApprovalStatusBadge'

interface KanbanCardProps {
  customer: Customer
  /** The contract-approval request for this customer, if it reached contract. */
  approval?: ContractApproval
  /** Open the approval (read the deal) — shown only when `approval` exists. */
  onViewApproval?: (approval: ContractApproval) => void
  /** Remove the lead with a recorded reason — shown only when provided (i.e.
   *  on the early pipeline stages, not the contract column). */
  onDelete?: (customer: Customer) => void
  /** When true the card cannot be dragged (a deal that reached the contract
   *  column can no longer move back to earlier stages). */
  locked?: boolean
  /** The property file matched to this customer (#7), if any — used to show the
   *  file + owner once allocated, or an «در انتظار تخصیص» badge while pending. */
  matchedProperty?: Property
}

/** A draggable customer card. The whole card is the drag handle; a click that
 *  doesn't cross the drag threshold opens the customer profile. */
export function KanbanCard({
  customer,
  approval,
  onViewApproval,
  onDelete,
  locked = false,
  matchedProperty,
}: KanbanCardProps) {
  const { t, i18n } = useTranslation([
    'customers',
    'properties',
    'approvals',
    'leadDeletions',
    'pipeline',
  ])
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: customer.id, disabled: locked })

  const budget = customer.requirement.budgetMax ?? customer.requirement.budgetMin

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
      onClick={() => navigate(`/customers/${customer.id}`)}
      className={cn(
        'group touch-none rounded-lg border bg-background p-3 shadow-sm transition-shadow hover:shadow-md',
        locked
          ? 'cursor-pointer'
          : 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-50',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium leading-tight">{customer.fullName}</p>
        <div className="flex shrink-0 items-center gap-1">
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(customer)
              }}
              className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
              aria-label={t('delete.title', { ns: 'leadDeletions' })}
              title={t('delete.title', { ns: 'leadDeletions' })}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {!locked && (
            <GripVertical className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          )}
        </div>
      </div>

      <div className="mt-2 space-y-1 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5" dir="ltr">
          <Phone className="h-3.5 w-3.5 shrink-0" />
          <span className="text-start">{customer.phone}</span>
        </p>
        <p className="flex items-center gap-1.5">
          <UserRound className="h-3.5 w-3.5 shrink-0" />
          {customer.assignedAgentName}
        </p>
        {customer.requirement.propertyType && (
          <p className="text-foreground/80">
            {t(`types.${customer.requirement.propertyType}`, {
              ns: 'properties',
            })}
            {budget ? ` · ${formatPriceUnit(budget, i18n.language)}` : ''}
          </p>
        )}
      </div>

      {/* Matched file (#7): while only requested it shows «در انتظار تخصیص» and
          the owner stays hidden; once allocated, the file + owner appear. */}
      {customer.matchedPropertyId && (
        <div className="mt-2 space-y-1 border-t pt-2 text-xs">
          {customer.matchedPending ? (
            <Badge variant="warning" className="gap-1">
              <Lock className="h-3 w-3" />
              {t('findFile.waitingLabel', { ns: 'pipeline' })}
            </Badge>
          ) : (
            <>
              <p className="flex items-center gap-1.5 text-foreground/80">
                <Home className="h-3.5 w-3.5 shrink-0" />
                {matchedProperty
                  ? `${matchedProperty.code} — ${matchedProperty.title}`
                  : t('findFile.select', { ns: 'pipeline' })}
              </p>
              {matchedProperty?.ownerName && (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <UserRound className="h-3.5 w-3.5 shrink-0" />
                  {t('owner.name', { ns: 'properties' })}:{' '}
                  {matchedProperty.ownerName}
                </p>
              )}
              {matchedProperty?.ownerPhone && (
                <p
                  className="flex items-center gap-1.5 text-muted-foreground"
                  dir="ltr"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  {matchedProperty.ownerPhone}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {approval && (
        <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
          <ApprovalStatusBadge status={approval.status} />
          {onViewApproval && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewApproval(approval)
              }}
              className="inline-flex items-center gap-1 text-xs text-primary transition-colors hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />
              {t('actions.review', { ns: 'approvals' })}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
