import { useTranslation } from 'react-i18next'
import { useDroppable } from '@dnd-kit/core'
import { cn } from '@/shared/utils/cn'
import { toPersianDigits } from '@/shared/utils/persian'
import {
  PIPELINE_STAGE,
  stageProgress,
  type PipelineStage,
} from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Property } from '@/features/properties/types/property.types'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { KanbanCard } from './KanbanCard'

interface KanbanColumnProps {
  stage: PipelineStage
  customers: Customer[]
  /** Approval requests keyed by customer id (contract column only). */
  approvalsByCustomer?: Map<string, ContractApproval>
  onViewApproval?: (approval: ContractApproval) => void
  /** Remove a lead with a recorded reason (early stages only). */
  onDelete?: (customer: Customer) => void
  /** Property bank keyed by id — to show a card's matched file + owner (#7). */
  propertyById?: Map<string, Property>
}

export function KanbanColumn({
  stage,
  customers,
  approvalsByCustomer,
  onViewApproval,
  onDelete,
  propertyById,
}: KanbanColumnProps) {
  const { t, i18n } = useTranslation('pipeline')
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const count =
    i18n.language === 'fa' ? toPersianDigits(customers.length) : customers.length
  // Cards in the contract column are settled deals — they can't be dragged back
  // to an earlier stage.
  const locked = stage === PIPELINE_STAGE.CONTRACT
  const progress = stageProgress(stage)
  const progressLabel =
    i18n.language === 'fa' ? `${toPersianDigits(progress)}٪` : `${progress}%`

  return (
    <div className="flex min-w-[260px] flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold">{t(`stages.${stage}`)}</h2>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{progressLabel}</span>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">
            {count}
          </span>
        </div>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-1 flex-col gap-2 rounded-lg border border-dashed p-2 transition-colors',
          isOver ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
        )}
      >
        {customers.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            {t('emptyColumn')}
          </p>
        ) : (
          customers.map((customer) => (
            <KanbanCard
              key={customer.id}
              customer={customer}
              approval={approvalsByCustomer?.get(customer.id)}
              onViewApproval={onViewApproval}
              onDelete={onDelete}
              locked={locked}
              matchedProperty={
                customer.matchedPropertyId
                  ? propertyById?.get(customer.matchedPropertyId)
                  : undefined
              }
            />
          ))
        )}
      </div>
    </div>
  )
}
