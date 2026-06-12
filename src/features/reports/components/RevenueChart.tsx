import { useTranslation } from 'react-i18next'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { Download } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { formatPrice } from '@/shared/utils/formatters'
import { exportCsv } from '../utils/exportCsv'
import type { RevenuePoint } from '../types/report.types'

interface RevenueChartProps {
  data: RevenuePoint[]
}

/** Monthly agency revenue, rendered as an area chart with CSV export. */
export function RevenueChart({ data }: RevenueChartProps) {
  const { t, i18n } = useTranslation('reports')
  const { formatDate } = useDateFormat()
  const rtl = i18n.language === 'fa'
  const lang = i18n.language

  const chartData = data.map((p) => ({
    ...p,
    label: formatDate(p.month, { month: 'short', year: '2-digit' }),
  }))

  const handleExport = () =>
    exportCsv(
      'monthly-revenue',
      [
        { label: t('range.month'), value: (r: RevenuePoint) => r.month.slice(0, 7) },
        { label: t('kpi.revenue'), value: (r) => r.revenue },
        { label: t('kpi.signedContracts'), value: (r) => r.contracts },
      ],
      data,
    )

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{t('charts.revenueTitle')}</CardTitle>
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
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="label"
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
            <Area
              type="monotone"
              dataKey="revenue"
              name={t('kpi.revenue')}
              stroke="#3b82f6"
              fill="url(#revenueFill)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
