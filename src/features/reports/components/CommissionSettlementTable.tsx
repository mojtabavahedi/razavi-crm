import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { formatNumber, formatPrice } from '@/shared/utils/formatters'
import { exportCsv } from '../utils/exportCsv'
import type { CommissionSettlement } from '../types/report.types'

interface CommissionSettlementTableProps {
  rows: CommissionSettlement[]
}

/** Advisor commission ready for settlement (پورسانت آماده تسویه). Seniors show
 *  their override earned on team deals alongside their own share. */
export function CommissionSettlementTable({
  rows,
}: CommissionSettlementTableProps) {
  const { t, i18n } = useTranslation('reports')
  const lang = i18n.language
  const toman = t('toman', { ns: 'contracts' })
  const money = (n: number) => (
    <span dir="ltr">
      {formatPrice(n, lang)} {toman}
    </span>
  )

  const totalPayable = rows.reduce((sum, r) => sum + r.total, 0)
  const totalContracts = rows.reduce((sum, r) => sum + r.contracts, 0)

  const columns: Column<CommissionSettlement>[] = [
    {
      key: 'agent',
      header: t('table.agent'),
      cell: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{r.agentName}</span>
          {r.isSenior && (
            <Badge variant="secondary">{t('table.seniorTag')}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'contracts',
      header: t('table.contracts'),
      cell: (r) => formatNumber(r.contracts, lang),
    },
    {
      key: 'ownShare',
      header: t('table.ownShare'),
      cell: (r) => money(r.ownShare),
    },
    {
      key: 'overrideShare',
      header: t('table.overrideShare'),
      cell: (r) => (r.overrideShare > 0 ? money(r.overrideShare) : '—'),
    },
    {
      key: 'total',
      header: t('table.total'),
      cell: (r) => <span className="font-medium">{money(r.total)}</span>,
    },
  ]

  const handleExport = () =>
    exportCsv(
      'commission-settlement',
      [
        { label: t('table.agent'), value: (r: CommissionSettlement) => r.agentName },
        { label: t('table.contracts'), value: (r) => r.contracts },
        { label: t('table.ownShare'), value: (r) => r.ownShare },
        { label: t('table.overrideShare'), value: (r) => r.overrideShare },
        { label: t('table.total'), value: (r) => r.total },
      ],
      rows,
    )

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{t('settlement.title')}</CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={rows.length === 0}
        >
          <Download className="h-4 w-4" />
          {t('export.csv')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.agentId}
          emptyMessage={t('states.empty', { ns: 'common' })}
        />
        {rows.length > 0 && (
          <div className="space-y-2 rounded-lg bg-muted/40 px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                {t('settlement.totalContracts')}
              </span>
              <span className="font-bold">
                {formatNumber(totalContracts, lang)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                {t('settlement.total')}
              </span>
              <span className="font-bold" dir="ltr">
                {formatPrice(totalPayable, lang)} {toman}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
