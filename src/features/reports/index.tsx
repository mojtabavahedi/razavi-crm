import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, FileSpreadsheet } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { DateRangeFilter } from './components/DateRangeFilter'
import { KpiCards } from './components/KpiCards'
import { RevenueChart } from './components/RevenueChart'
import { AgentPerformanceChart } from './components/AgentPerformanceChart'
import { CommissionSettlementTable } from './components/CommissionSettlementTable'
import { BreakdownTables } from './components/BreakdownTables'
import { useReports } from './hooks/useReports'
import { exportExcel, type ExcelSection } from './utils/exportExcel'
import type { ReportRange, ReportsData } from './types/report.types'

/** Default range: the trailing twelve months up to today (covers the full
 *  contract archive so the charts and breakdowns are rich). */
function defaultRange(): ReportRange {
  const to = new Date()
  const from = new Date(to)
  from.setMonth(from.getMonth() - 12)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}

export default function ReportsPage() {
  const { t } = useTranslation(['reports', 'properties', 'users'])
  const initial = useMemo(defaultRange, [])
  const [range, setRange] = useState<ReportRange>(initial)

  const { data, isLoading, isFetching } = useReports(range)

  /** Assemble the full multi-section workbook from the report bundle. */
  const buildSections = (d: ReportsData): ExcelSection[] => {
    const k = d.kpis
    return [
      {
        title: t('export.kpiSection'),
        headers: [t('export.metric'), t('export.value')],
        rows: [
          [t('kpi.activeFiles'), k.activeFiles],
          [t('kpi.signedContracts'), k.signedContracts],
          [t('kpi.revenue'), k.revenue],
          [t('kpi.pendingCommission'), k.pendingCommission],
          [t('kpi.totalVolume'), k.totalVolume],
          [t('kpi.avgDealSize'), k.avgDealSize],
          [t('kpi.saleContracts'), k.saleContracts],
          [t('kpi.rentContracts'), k.rentContracts],
        ],
      },
      {
        title: t('charts.revenueTitle'),
        headers: [
          t('range.month'),
          t('table.contracts'),
          t('table.volume'),
          t('kpi.revenue'),
        ],
        rows: d.revenue.map((p) => [
          p.month.slice(0, 7),
          p.contracts,
          p.volume,
          p.revenue,
        ]),
      },
      {
        title: t('charts.performanceTitle'),
        headers: [
          t('table.agent'),
          t('table.contracts'),
          t('table.volume'),
          t('table.commission'),
        ],
        rows: d.performance.map((r) => [
          r.agentName,
          r.contracts,
          r.volume,
          r.commission,
        ]),
      },
      {
        title: t('settlement.title'),
        headers: [
          t('table.agent'),
          t('table.seniorTag'),
          t('table.contracts'),
          t('table.ownShare'),
          t('table.overrideShare'),
          t('table.total'),
        ],
        rows: d.settlement.map((r) => [
          r.agentName,
          r.isSenior ? t('table.seniorTag') : '—',
          r.contracts,
          r.ownShare,
          r.overrideShare,
          r.total,
        ]),
      },
      {
        title: t('breakdown.byTypeTitle'),
        headers: [
          t('breakdown.propertyType'),
          t('table.contracts'),
          t('table.volume'),
          t('table.commission'),
        ],
        rows: d.byPropertyType.map((r) => [
          r.propertyType === 'unknown'
            ? t('breakdown.unknownType')
            : t(`types.${r.propertyType}`, { ns: 'properties' }),
          r.contracts,
          r.volume,
          r.commission,
        ]),
      },
      {
        title: t('breakdown.byRegionTitle'),
        headers: [t('breakdown.region'), t('table.contracts'), t('table.volume')],
        rows: d.byRegion.map((r) => [r.region, r.contracts, r.volume]),
      },
    ]
  }

  const handleExportExcel = () => {
    if (!data) return
    const title = `${t('title')} — ${range.from} / ${range.to}`
    exportExcel(`razavi-report-${range.from}_${range.to}`, title, buildSections(data))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button
            onClick={handleExportExcel}
            disabled={!data}
            className="gap-2"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {t('export.excel')}
          </Button>
        }
      />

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

          <BreakdownTables
            byPropertyType={data.byPropertyType}
            byRegion={data.byRegion}
          />

          <CommissionSettlementTable rows={data.settlement} />
        </div>
      )}
    </div>
  )
}
