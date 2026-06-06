import { useTranslation } from 'react-i18next'
import {
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  LabelList,
  Tooltip,
  Cell,
} from 'recharts'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { toPersianDigits } from '@/shared/utils/persian'
import type { FunnelStage } from '../hooks/useDashboardData'

const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7']

interface SalesFunnelProps {
  data: FunnelStage[]
}

/** Four-stage sales funnel rendered with Recharts. */
export function SalesFunnel({ data }: SalesFunnelProps) {
  const { t, i18n } = useTranslation('dashboard')
  const fa = i18n.language === 'fa'

  const chartData = data.map((stage, i) => ({
    name: t(`salesFunnel.stages.${stage.key}`),
    value: stage.value,
    label: fa ? toPersianDigits(stage.value) : String(stage.value),
    fill: COLORS[i],
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('salesFunnel.title')}</CardTitle>
        <CardDescription>{t('salesFunnel.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <FunnelChart>
            <Tooltip
              formatter={(value: number) =>
                fa ? toPersianDigits(value) : value
              }
            />
            <Funnel dataKey="value" data={chartData} isAnimationActive>
              <LabelList
                position="right"
                fill="hsl(var(--foreground))"
                stroke="none"
                dataKey="name"
                className="text-xs"
              />
              <LabelList
                position="center"
                fill="#fff"
                stroke="none"
                dataKey="label"
              />
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Funnel>
          </FunnelChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
