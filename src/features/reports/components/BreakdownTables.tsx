import { useTranslation } from 'react-i18next'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { formatNumber, formatPrice } from '@/shared/utils/formatters'
import type {
  PropertyTypeBreakdown,
  RegionBreakdown,
} from '../types/report.types'

interface BreakdownTablesProps {
  byPropertyType: PropertyTypeBreakdown[]
  byRegion: RegionBreakdown[]
}

/** Two analytical breakdowns of the signed deals: by property type and by
 *  district. Adds depth to the management reports (requirement #3). */
export function BreakdownTables({
  byPropertyType,
  byRegion,
}: BreakdownTablesProps) {
  const { t, i18n } = useTranslation(['reports', 'properties'])
  const lang = i18n.language
  const toman = t('toman', { ns: 'contracts' })
  const money = (n: number) => (
    <span dir="ltr">
      {formatPrice(n, lang)} {toman}
    </span>
  )

  const typeColumns: Column<PropertyTypeBreakdown>[] = [
    {
      key: 'type',
      header: t('breakdown.propertyType'),
      cell: (r) =>
        r.propertyType === 'unknown'
          ? t('breakdown.unknownType')
          : t(`types.${r.propertyType}`, { ns: 'properties' }),
    },
    {
      key: 'contracts',
      header: t('table.contracts'),
      cell: (r) => formatNumber(r.contracts, lang),
    },
    {
      key: 'volume',
      header: t('table.volume'),
      cell: (r) => money(r.volume),
    },
    {
      key: 'commission',
      header: t('table.commission'),
      cell: (r) => money(r.commission),
    },
  ]

  const regionColumns: Column<RegionBreakdown>[] = [
    {
      key: 'region',
      header: t('breakdown.region'),
      cell: (r) => r.region,
    },
    {
      key: 'contracts',
      header: t('table.contracts'),
      cell: (r) => formatNumber(r.contracts, lang),
    },
    {
      key: 'volume',
      header: t('table.volume'),
      cell: (r) => money(r.volume),
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('breakdown.byTypeTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={typeColumns}
            rows={byPropertyType}
            rowKey={(r) => r.propertyType}
            emptyMessage={t('states.empty', { ns: 'common' })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('breakdown.byRegionTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={regionColumns}
            rows={byRegion}
            rowKey={(r) => r.region}
            emptyMessage={t('states.empty', { ns: 'common' })}
          />
        </CardContent>
      </Card>
    </div>
  )
}
