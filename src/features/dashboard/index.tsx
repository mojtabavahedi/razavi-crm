import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import { ROLE } from '@/types/enums'
import { useDashboardData } from './hooks/useDashboardData'
import { AdvisorDashboard } from './components/AdvisorDashboard'
import { TeamView } from './components/TeamView'
import { ManagerDashboard } from './components/ManagerDashboard'

export default function DashboardPage() {
  const { t } = useTranslation('dashboard')
  const { user } = useAuth()
  const displayName = useDisplayName(user)
  const { hasRole } = useRoleAccess()
  const { data, isLoading } = useDashboardData()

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
          {hasRole(ROLE.SENIOR) && <TeamView data={data.team} />}

          {/* System manager only */}
          {hasRole(ROLE.ADMIN) && <ManagerDashboard data={data.manager} />}
        </div>
      )}
    </div>
  )
}
