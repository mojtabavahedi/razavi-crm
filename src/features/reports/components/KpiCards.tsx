import { useTranslation } from 'react-i18next'
import {
  Building2,
  FileSignature,
  TrendingUp,
  Wallet,
  Coins,
  Scale,
  Tag,
  KeyRound,
} from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { formatNumber, formatPrice } from '@/shared/utils/formatters'
import type { ReportKpis } from '../types/report.types'

interface KpiCardsProps {
  kpis: ReportKpis
}

/** The headline KPIs — eight cards covering activity, income and deal mix. */
export function KpiCards({ kpis }: KpiCardsProps) {
  const { t, i18n } = useTranslation('reports')
  const lang = i18n.language

  const cards = [
    {
      label: t('kpi.activeFiles'),
      value: formatNumber(kpis.activeFiles, lang),
      icon: Building2,
    },
    {
      label: t('kpi.signedContracts'),
      value: formatNumber(kpis.signedContracts, lang),
      icon: FileSignature,
    },
    {
      label: t('kpi.revenue'),
      value: formatPrice(kpis.revenue, lang),
      icon: TrendingUp,
    },
    {
      label: t('kpi.pendingCommission'),
      value: formatPrice(kpis.pendingCommission, lang),
      icon: Wallet,
    },
    {
      label: t('kpi.totalVolume'),
      value: formatPrice(kpis.totalVolume, lang),
      icon: Coins,
    },
    {
      label: t('kpi.avgDealSize'),
      value: formatPrice(kpis.avgDealSize, lang),
      icon: Scale,
    },
    {
      label: t('kpi.saleContracts'),
      value: formatNumber(kpis.saleContracts, lang),
      icon: Tag,
    },
    {
      label: t('kpi.rentContracts'),
      value: formatNumber(kpis.rentContracts, lang),
      icon: KeyRound,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-xl font-bold">{card.value}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
