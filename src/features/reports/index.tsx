import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { DateRangeFilter } from './components/DateRangeFilter'
import { KpiCards } from './components/KpiCards'
import { RevenueChart } from './components/RevenueChart'
import { AgentPerformanceChart } from './components/AgentPerformanceChart'
import { CommissionSettlementTable } from './components/CommissionSettlementTable'
import { useReports } from './hooks/useReports'
import type { ReportRange } from './types/report.types'

/** Default range: the trailing six months up to today. */
function defaultRange(): ReportRange {
  const to = new Date()
  const from = new Date(to)
  from.setMonth(from.getMonth() - 6)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}

export default function ReportsPage() {
  const { t } = useTranslation('reports')
  const initial = useMemo(defaultRange, [])
  const [range, setRange] = useState<ReportRange>(initial)

  const { data, isLoading, isFetching } = useReports(range)

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />

      <DateRangeFilter value={range} onChange={setRange} />

      {isLoading || !data ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div
          className={`space-y-6 ${
            isFetching ? 'opacity-60 transition-opacity' : ''
          }`}
        >
          <KpiCards kpis={data.kpis} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <RevenueChart data={data.revenue} />
            <AgentPerformanceChart data={data.performance} />
          </div>

          <CommissionSettlementTable rows={data.settlement} />
        </div>
      )}
    </div>
  )
}
