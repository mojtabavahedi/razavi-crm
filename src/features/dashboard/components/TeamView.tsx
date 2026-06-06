import { useTranslation } from 'react-i18next'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { toPersianDigits } from '@/shared/utils/persian'
import type { TeamMember } from '../hooks/useDashboardData'

interface TeamViewProps {
  data: TeamMember[]
}

/** Senior-agent view: status of the team's files. */
export function TeamView({ data }: TeamViewProps) {
  const { t, i18n } = useTranslation('dashboard')
  const fa = i18n.language === 'fa'
  const num = (n: number) => (fa ? toPersianDigits(n) : String(n))
  const pct = (n: number) => {
    const v = Math.round(n * 100)
    return fa ? `${toPersianDigits(v)}٪` : `${v}%`
  }

  const columns: Column<TeamMember>[] = [
    { key: 'name', header: t('team.agent'), cell: (r) => r.name },
    {
      key: 'activeFiles',
      header: t('team.activeFiles'),
      cell: (r) => num(r.activeFiles),
    },
    { key: 'deals', header: t('team.deals'), cell: (r) => num(r.deals) },
    {
      key: 'conversion',
      header: t('team.conversion'),
      cell: (r) => pct(r.conversion),
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('team.title')}</CardTitle>
        <CardDescription>{t('team.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable columns={columns} rows={data} rowKey={(r) => r.id} />
      </CardContent>
    </Card>
  )
}
