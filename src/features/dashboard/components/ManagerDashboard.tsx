import { useTranslation } from 'react-i18next'
import { TrendingUp, Handshake, Users, BarChart3 } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { DateField } from '@/shared/components/ui/DateField'
import { Label } from '@/shared/components/ui/label'
import { formatPrice, formatNumber } from '@/shared/utils/formatters'
import type { ManagerKpis, DashboardRange } from '../hooks/useDashboardData'

interface ManagerDashboardProps {
  data: ManagerKpis
  /** Optional office-KPI date range filter (requirement #15). */
  range?: DashboardRange
  onRangeChange?: (range: DashboardRange) => void
}

/** Manager-only view: office-wide KPIs, with an optional date range filter. */
export function ManagerDashboard({
  data,
  range,
  onRangeChange,
}: ManagerDashboardProps) {
  const { t, i18n } = useTranslation('dashboard')
  const lang = i18n.language

  const kpis = [
    {
      label: t('manager.totalRevenue'),
      value: formatPrice(data.totalRevenue, lang),
      icon: TrendingUp,
    },
    {
      label: t('manager.totalDeals'),
      value: formatNumber(data.totalDeals, lang),
      icon: Handshake,
    },
    {
      label: t('manager.activeAgents'),
      value: formatNumber(data.activeAgents, lang),
      icon: Users,
    },
    {
      label: t('manager.avgDealSize'),
      value: formatPrice(data.avgDealSize, lang),
      icon: BarChart3,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('manager.title')}</CardTitle>
        <CardDescription>{t('manager.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {range && onRangeChange && (
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('manager.rangeFrom')}</Label>
              <DateField
                value={range.from}
                max={range.to}
                onChange={(from) => onRangeChange({ ...range, from })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('manager.rangeTo')}</Label>
              <DateField
                value={range.to}
                min={range.from}
                onChange={(to) => onRangeChange({ ...range, to })}
              />
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon
            return (
              <div key={kpi.label} className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {kpi.label}
                  </span>
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-2 text-lg font-bold">{kpi.value}</p>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
