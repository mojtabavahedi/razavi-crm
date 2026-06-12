import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Phone, UserRound, ChevronLeft, Eye, Trash2, Lock } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import { PIPELINE_STAGE } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { ApprovalStatusBadge } from '@/features/approvals/components/ApprovalStatusBadge'
import { nextStage } from '../boardStages'
import { StageTrack } from './StageTrack'

interface CustomerStageRowProps {
  customer: Customer
  /** The contract-approval request for this customer, if it reached contract. */
  approval?: ContractApproval
  /** Open the approval (read the deal) — shown only when `approval` exists. */
  onViewApproval?: (approval: ContractApproval) => void
  /** Advance the customer one stage forward (button replaces drag — #2). */
  onAdvance?: (customer: Customer) => void
  /** Remove the lead with a recorded reason (early stages only). */
  onDelete?: (customer: Customer) => void
}

/** One customer competing for a file, rendered as a single tidy row: identity,
 *  a compact funnel track, and a forward «مرحله بعد» action. Replaces the
 *  draggable Kanban card so a file pursued by many customers stays readable. */
export function CustomerStageRow({
  customer,
  approval,
  onViewApproval,
  onAdvance,
  onDelete,
}: CustomerStageRowProps) {
  const { t } = useTranslation(['pipeline', 'customers', 'approvals', 'leadDeletions'])
  const navigate = useNavigate()

  const atContract = customer.stage === PIPELINE_STAGE.CONTRACT
  // A customer whose matched file is only requested (تیکت تخصیص) can't advance
  // past «فایل مناسب» until the senior approves the allocation (#7).
  const blockedByPending =
    customer.matchedPending && customer.stage === PIPELINE_STAGE.MATCHED_FILE
  const upcoming = nextStage(customer.stage)
  const canAdvance = Boolean(onAdvance) && !atContract && !blockedByPending && upcoming

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
      {/* Identity */}
      <div className="min-w-0 sm:w-48">
        <button
          type="button"
          onClick={() => navigate(`/customers/${customer.id}`)}
          className="truncate text-start font-medium leading-tight hover:underline"
          title={t('viewProfile')}
        >
          {customer.fullName}
        </button>
        <p
          className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"
          dir="ltr"
        >
          <Phone className="h-3.5 w-3.5 shrink-0" />
          <span className="text-start">{customer.phone}</span>
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound className="h-3.5 w-3.5 shrink-0" />
          {customer.assignedAgentName}
        </p>
      </div>

      {/* Funnel track */}
      <div className="min-w-0 flex-1">
        <StageTrack stage={customer.stage} />
        {blockedByPending && (
          <Badge variant="warning" className="mt-2 gap-1">
            <Lock className="h-3 w-3" />
            {t('findFile.waitingLabel')}
          </Badge>
        )}
        {approval && (
          <div className="mt-2 flex items-center gap-2">
            <ApprovalStatusBadge status={approval.status} />
            {onViewApproval && (
              <button
                type="button"
                onClick={() => onViewApproval(approval)}
                className="inline-flex items-center gap-1 text-xs text-primary transition-colors hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                {t('actions.review', { ns: 'approvals' })}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center justify-end gap-2">
        {onDelete && !atContract && (
          <button
            type="button"
            onClick={() => onDelete(customer)}
            className="text-muted-foreground transition-colors hover:text-destructive"
            aria-label={t('delete.title', { ns: 'leadDeletions' })}
            title={t('delete.title', { ns: 'leadDeletions' })}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        {atContract ? (
          <Badge variant="success">{t('stages.contract')}</Badge>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={!canAdvance}
            onClick={() => onAdvance?.(customer)}
            title={upcoming ? t('advanceTo', { stage: t(`stages.${upcoming}`) }) : ''}
          >
            {upcoming ? t(`stages.${upcoming}`) : t('advance')}
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
