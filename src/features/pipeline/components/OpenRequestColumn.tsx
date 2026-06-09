import { useTranslation } from 'react-i18next'
import { useDroppable } from '@dnd-kit/core'
import { Home } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toPersianDigits } from '@/shared/utils/persian'
import { PIPELINE_STAGE, stageProgress } from '@/types/enums'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Property } from '@/features/properties/types/property.types'
import { KanbanCard } from './KanbanCard'

/** Drop-target id prefix for a free-file card; a customer dropped on one is
 *  matched to that file and jumps to «تماس با مالک» (#5). */
export const FILE_DROP_PREFIX = 'file:'

interface OpenRequestColumnProps {
  customers: Customer[]
  freeFiles: Property[]
  onDelete?: (customer: Customer) => void
}

function FreeFileCard({ property }: { property: Property }) {
  const { t, i18n } = useTranslation(['pipeline', 'properties'])
  const { setNodeRef, isOver } = useDroppable({
    id: `${FILE_DROP_PREFIX}${property.id}`,
  })
  const amount = property.price || (property.deposit ?? 0) + (property.rent ?? 0)
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg border bg-background p-3 text-xs shadow-sm transition-colors',
        isOver ? 'border-primary bg-primary/10' : 'border-border',
      )}
    >
      <p className="flex items-center gap-1.5 font-medium">
        <Home className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        {property.code} — {property.title}
      </p>
      <p className="mt-1 text-muted-foreground">
        {t(`types.${property.propertyType}`, { ns: 'properties' })} ·{' '}
        {property.region} · {formatPriceUnit(amount, i18n.language)}
      </p>
    </div>
  )
}

/** The «درخواست باز» column, split into two sub-columns: «مشتری خام» (raw
 *  registered customers) and «ملک آزاد» (free files). Dropping a customer onto a
 *  file matches them and advances to «تماس با مالک» (#5). */
export function OpenRequestColumn({
  customers,
  freeFiles,
  onDelete,
}: OpenRequestColumnProps) {
  const { t, i18n } = useTranslation('pipeline')
  const fa = i18n.language === 'fa'
  const { setNodeRef: setRawRef, isOver: rawOver } = useDroppable({
    id: PIPELINE_STAGE.REGISTERED,
  })
  const total = customers.length + freeFiles.length
  const count = fa ? toPersianDigits(total) : total
  const progress = stageProgress(PIPELINE_STAGE.REGISTERED)
  const progressLabel = fa ? `${toPersianDigits(progress)}٪` : `${progress}%`

  return (
    <div className="flex min-w-[320px] flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold">
          {t('stages.registered')}
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{progressLabel}</span>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">
            {count}
          </span>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-2">
        {/* مشتری خام */}
        <div className="flex flex-col">
          <p className="mb-1 text-center text-xs text-muted-foreground">
            {t('openRequest.rawCustomers')}
          </p>
          <div
            ref={setRawRef}
            className={cn(
              'flex flex-1 flex-col gap-2 rounded-lg border border-dashed p-2 transition-colors',
              rawOver ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
            )}
          >
            {customers.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {t('emptyColumn')}
              </p>
            ) : (
              customers.map((c) => (
                <KanbanCard key={c.id} customer={c} onDelete={onDelete} />
              ))
            )}
          </div>
        </div>

        {/* ملک آزاد */}
        <div className="flex flex-col">
          <p className="mb-1 text-center text-xs text-muted-foreground">
            {t('openRequest.freeFiles')}
          </p>
          <div className="flex flex-1 flex-col gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-2">
            {freeFiles.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {t('openRequest.noFreeFiles')}
              </p>
            ) : (
              freeFiles.map((p) => <FreeFileCard key={p.id} property={p} />)
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
