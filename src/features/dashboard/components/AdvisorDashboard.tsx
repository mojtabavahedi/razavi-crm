import { useTranslation } from 'react-i18next'
import {
  Building2,
  Users,
  CalendarCheck,
  FileText,
  Sparkles,
  Handshake,
  Target,
} from 'lucide-react'
import { toPersianDigits } from '@/shared/utils/persian'
import { SalesFunnel } from './SalesFunnel'
import { TodayReminders } from './TodayReminders'
import { ProgressChart } from './ProgressChart'
import type { DashboardData } from '../hooks/useDashboardData'

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof Building2
}) {
  return (
    <div className="rounded-lg border bg-background p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <p className="mt-3 text-2xl font-bold">{value}</p>
    </div>
  )
}

interface AdvisorDashboardProps {
  data: DashboardData
}

/** Base dashboard shown to every role. */
export function AdvisorDashboard({ data }: AdvisorDashboardProps) {
  const { t, i18n } = useTranslation('dashboard')
  const fa = i18n.language === 'fa'
  const num = (n: number) => (fa ? toPersianDigits(n) : String(n))

  const visits = data.funnel.find((s) => s.key === 'visits')?.value ?? 0
  const deals = data.funnel.find((s) => s.key === 'deals')?.value ?? 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={t('stats.activeProperties')}
          value={num(data.activeFiles)}
          icon={Building2}
        />
        <StatCard
          label={t('stats.openLeads')}
          value={num(data.openRequests)}
          icon={Users}
        />
        <StatCard
          label={t('stats.matchedFiles')}
          value={num(data.matchedFiles)}
          icon={Sparkles}
        />
        <StatCard
          label={t('stats.todayNegotiations')}
          value={num(data.todayNegotiations)}
          icon={Handshake}
        />
        <StatCard label={t('stats.todayVisits')} value={num(visits)} icon={CalendarCheck} />
        <StatCard label={t('stats.monthlyContracts')} value={num(deals)} icon={FileText} />
        <StatCard
          label={t('stats.needsMatchFiles')}
          value={num(data.needsMatchFiles)}
          icon={Target}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SalesFunnel data={data.funnel} />
        <TodayReminders data={data.reminders} />
      </div>

      <ProgressChart data={data.progress} />
    </div>
  )
}
