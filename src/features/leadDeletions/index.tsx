import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Select } from '@/shared/components/ui/select'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Label } from '@/shared/components/ui/label'
import { Badge } from '@/shared/components/ui/badge'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useDataScope } from '@/shared/hooks/useDataScope'
import {
  PIPELINE_STAGE,
  PIPELINE_STAGES,
  type PipelineStage,
} from '@/types/enums'
import { useLeadDeletions } from './hooks/useLeadDeletions'
import type { LeadDeletion } from './types/leadDeletion.types'

export default function LeadDeletionsPage() {
  const { t } = useTranslation(['leadDeletions', 'pipeline', 'users'])
  const { formatDate } = useDateFormat()
  const { agentIds } = useDataScope()

  const [stage, setStage] = useState<PipelineStage | ''>('')
  const { data: deletions = [], isLoading } = useLeadDeletions({
    agentIds: agentIds ?? undefined,
    stage: stage || undefined,
  })

  // The contract column has no delete action, so only the early stages can
  // appear here — keep the filter to those.
  const filterableStages = PIPELINE_STAGES.filter(
    (s) => s !== PIPELINE_STAGE.CONTRACT,
  )

  const columns: Column<LeadDeletion>[] = [
    {
      key: 'customer',
      header: t('table.customer'),
      cell: (d) => (
        <div>
          <p className="font-medium">{d.customerName}</p>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {d.customerPhone}
          </p>
        </div>
      ),
    },
    {
      key: 'agent',
      header: t('table.agent'),
      cell: (d) => <span className="text-sm">{d.agentName}</span>,
    },
    {
      key: 'stage',
      header: t('table.stage'),
      cell: (d) => (
        <Badge variant="muted">
          {t(`stages.${d.stage}`, { ns: 'pipeline' })}
        </Badge>
      ),
    },
    {
      key: 'reason',
      header: t('table.reason'),
      cell: (d) => <span className="text-sm">{d.reason}</span>,
    },
    {
      key: 'deletedBy',
      header: t('table.deletedBy'),
      cell: (d) => (
        <div className="text-sm">
          <p>{d.deletedByName}</p>
          <p className="text-xs text-muted-foreground">
            {t(`roles.${d.deletedByRole}`, { ns: 'users' })}
          </p>
        </div>
      ),
    },
    {
      key: 'date',
      header: t('table.date'),
      cell: (d) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(d.deletedAt, { month: 'short', day: 'numeric' })}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />

      <Card>
        <CardContent className="p-4">
          <div className="max-w-xs space-y-1.5">
            <Label>{t('table.stage')}</Label>
            <Select
              value={stage}
              onChange={(e) => setStage(e.target.value as PipelineStage | '')}
            >
              <option value="">{t('filters.allStages')}</option>
              {filterableStages.map((s) => (
                <option key={s} value={s}>
                  {t(`stages.${s}`, { ns: 'pipeline' })}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={deletions}
          rowKey={(d) => d.id}
          emptyMessage={t('empty')}
        />
      )}
    </div>
  )
}
