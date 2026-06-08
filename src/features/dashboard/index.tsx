import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import { ROLE } from '@/types/enums'
import {
  useDashboardData,
  type DashboardRange,
} from './hooks/useDashboardData'
import { AdvisorDashboard } from './components/AdvisorDashboard'
import { TeamView } from './components/TeamView'
import { Followups } from './components/Followups'
import { ManagerDashboard } from './components/ManagerDashboard'

/** Default office-KPI range: the current year to date. */
function defaultRange(): DashboardRange {
  const now = new Date()
  const from = `${now.getFullYear()}-01-01`
  const to = now.toISOString().slice(0, 10)
  return { from, to }
}

export default function DashboardPage() {
  const { t } = useTranslation('dashboard')
  const { user } = useAuth()
  const displayName = useDisplayName(user)
  const { hasRole } = useRoleAccess()
  const [range, setRange] = useState<DashboardRange>(defaultRange)
  const { data, isLoading } = useDashboardData(range)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('welcome', { name: displayName })}
      />

      {isLoading || !data ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Everyone */}
          <AdvisorDashboard data={data} />

          {/* Senior advisors and above */}
          {hasRole(ROLE.SENIOR) && (
            <>
              <TeamView data={data.team} />
              <Followups data={data.followups} />
            </>
          )}

          {/* System manager + legal advisor: office KPIs with a date range. */}
          {hasRole(ROLE.ADMIN) && (
            <ManagerDashboard
              data={data.manager}
              range={range}
              onRangeChange={setRange}
            />
          )}
        </div>
      )}
    </div>
  )
}
