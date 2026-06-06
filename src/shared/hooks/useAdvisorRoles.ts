import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useAgents } from '@/features/customers/hooks/useCustomers'

/** Resolve an advisor's role (مشاور / مشاور ارشد) from the org chart. A senior
 *  advisor is anyone who manages at least one other advisor (`managerId`).
 *  Shared by the customer & contract tables (role label next to the name). */
export function useAdvisorRoles() {
  const { t } = useTranslation('users')
  const { data: agents = [] } = useAgents()

  const seniorIds = useMemo(
    () => new Set(agents.map((a) => a.managerId).filter(Boolean) as string[]),
    [agents],
  )

  const isSenior = (agentId: string) => seniorIds.has(agentId)
  const roleLabel = (agentId: string) =>
    t(isSenior(agentId) ? 'roles.senior' : 'roles.agent')

  return { seniorIds, isSenior, roleLabel }
}
