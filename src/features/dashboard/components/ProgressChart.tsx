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
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import type { ProgressPoint } from '../hooks/useDashboardData'

interface ProgressChartProps {
  data: ProgressPoint[]
}

/** Monthly listings vs. contracts, rendered with Recharts. */
export function ProgressChart({ data }: ProgressChartProps) {
  const { t, i18n } = useTranslation('dashboard')
  const { formatDate } = useDateFormat()
  const rtl = i18n.language === 'fa'

  const chartData = data.map((p) => ({
    ...p,
    label: formatDate(p.month, { month: 'short', year: '2-digit' }),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('progress.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} barGap={6}>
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
            />
            <Tooltip
              contentStyle={{
                background: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="files"
              name={t('progress.files')}
              fill="#3b82f6"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="contracts"
              name={t('progress.contracts')}
              fill="#a855f7"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
