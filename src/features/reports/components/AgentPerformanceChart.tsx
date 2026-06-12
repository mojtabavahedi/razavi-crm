import { useTranslation } from 'react-i18next'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { Download } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { formatPrice } from '@/shared/utils/formatters'
import { exportCsv } from '../utils/exportCsv'
import type { AgentPerformance } from '../types/report.types'

interface AgentPerformanceChartProps {
  data: AgentPerformance[]
}

/** Per-advisor commission generated over the range, with CSV export. */
export function AgentPerformanceChart({ data }: AgentPerformanceChartProps) {
  const { t, i18n } = useTranslation('reports')
  const rtl = i18n.language === 'fa'
  const lang = i18n.language

  const handleExport = () =>
    exportCsv(
      'agent-performance',
      [
        { label: t('table.agent'), value: (r: AgentPerformance) => r.agentName },
        { label: t('table.contracts'), value: (r) => r.contracts },
        { label: t('table.volume'), value: (r) => r.volume },
        { label: t('table.commission'), value: (r) => r.commission },
      ],
      data,
    )

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{t('charts.performanceTitle')}</CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={data.length === 0}
        >
          <Download className="h-4 w-4" />
          {t('export.csv')}
        </Button>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="agentName"
              reversed={rtl}
              tick={{ fontSize: 12 }}
              stroke="hsl(var(--muted-foreground))"
            />
            <YAxis
              orientation={rtl ? 'right' : 'left'}
              tick={{ fontSize: 12 }}
              stroke="hsl(var(--muted-foreground))"
              width={80}
              tickFormatter={(v: number) => formatPrice(v, lang)}
            />
            <Tooltip
              formatter={(v: number) => formatPrice(v, lang)}
              contentStyle={{
                background: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="commission"
              name={t('table.commission')}
              fill="#a855f7"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
