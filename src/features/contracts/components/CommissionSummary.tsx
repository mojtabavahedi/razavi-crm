import { useTranslation } from 'react-i18next'
import { formatPrice } from '@/shared/utils/formatters'
import type { CommissionBreakdown } from '../utils/commission'

interface CommissionSummaryProps {
  breakdown: CommissionBreakdown
}

/** Read-only breakdown of the auto-computed agency commission. Rendered inside
 *  the contract form and the detail view. */
export function CommissionSummary({ breakdown }: CommissionSummaryProps) {
  const { t, i18n } = useTranslation('contracts')
  const lang = i18n.language
  const money = (n: number) => `${formatPrice(n, lang)} ${t('toman')}`

  const rows: { label: string; value: string; strong?: boolean }[] = [
    { label: t('commission.sellerShare'), value: money(breakdown.sellerShare) },
    { label: t('commission.buyerShare'), value: money(breakdown.buyerShare) },
    { label: t('commission.subtotal'), value: money(breakdown.subtotal) },
    { label: t('commission.vat'), value: money(breakdown.vat) },
    { label: t('commission.total'), value: money(breakdown.total), strong: true },
    { label: t('commission.agentShare'), value: money(breakdown.agentShare) },
  ]

  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <h4 className="mb-3 text-sm font-semibold">{t('commission.title')}</h4>
      <dl className="space-y-1.5 text-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4"
          >
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className={row.strong ? 'font-bold' : 'font-medium'}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
