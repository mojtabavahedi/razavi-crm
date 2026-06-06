import { useQuery } from '@tanstack/react-query'
import { USE_MOCK, mockDelay } from '@/services/mock'
import client from '@/services/api.client'
import { useDataScope } from '@/shared/hooks/useDataScope'
import {
  CONTRACT_STATUS,
  LISTING_STATUS,
  PIPELINE_STAGE,
  type PipelineStage,
} from '@/types/enums'
import { computeCommission } from '@/features/contracts/utils/commission'
import { mockContracts } from '@/services/mock/contracts.mock'
import { mockProperties } from '@/services/mock/properties.mock'
import { mockCustomers, mockAgents } from '@/services/mock/customers.mock'
import type { Contract } from '@/features/contracts/types/contract.types'
import type { Customer } from '@/features/customers/types/customer.types'

export interface FunnelStage {
  key: 'leads' | 'visits' | 'offers' | 'deals'
  value: number
}

export interface Reminder {
  id: string
  /** Customer the follow-up is about. */
  customer: string
  /** Pipeline stage the customer is in — ties each follow-up to a قیف فروش
   *  column so the list always mirrors the sales funnel. */
  stage: PipelineStage
  priority: 'high' | 'medium' | 'low'
  /** Last logged contact (ISO) — undefined when never contacted. */
  lastContactAt?: string
}

export interface ProgressPoint {
  /** First day of the month as an ISO date — the chart localizes the label. */
  month: string
  files: number
  contracts: number
}

export interface TeamMember {
  id: string
  name: string
  activeFiles: number
  deals: number
  conversion: number
}

export interface ManagerKpis {
  totalRevenue: number
  totalDeals: number
  activeAgents: number
  avgDealSize: number
}

export interface DashboardData {
  /** Active listings the user owns/oversees (فایل فعال). */
  activeFiles: number
  funnel: FunnelStage[]
  reminders: Reminder[]
  progress: ProgressPoint[]
  team: TeamMember[]
  manager: ManagerKpis
}

const DAY_MS = 1000 * 60 * 60 * 24
const MAX_REMINDERS = 6

/** Today's follow-ups (پیگیری‌های امروز), derived live from the pipeline so the
 *  list always mirrors the قیف فروش: every open customer yields one follow-up
 *  tied to its current stage, and urgency grows the longer since the last
 *  contact. Recency is measured against the most recent activity in the data set
 *  (not the wall clock) so the spread stays meaningful no matter when it's
 *  viewed. */
function buildReminders(customers: Customer[]): Reminder[] {
  if (customers.length === 0) return []

  const lastTouch = (c: Customer) => c.lastContactAt ?? c.createdAt
  const anchor = customers.reduce(
    (max, c) => Math.max(max, new Date(lastTouch(c)).getTime()),
    0,
  )

  const priorityOf = (c: Customer): Reminder['priority'] => {
    if (!c.lastContactAt) return 'high'
    const days = (anchor - new Date(c.lastContactAt).getTime()) / DAY_MS
    if (days >= 5) return 'high'
    if (days >= 2) return 'medium'
    return 'low'
  }

  const rank: Record<Reminder['priority'], number> = { high: 0, medium: 1, low: 2 }

  return customers
    .map((c) => ({
      id: c.id,
      customer: c.fullName,
      stage: c.stage,
      priority: priorityOf(c),
      lastContactAt: c.lastContactAt,
    }))
    .sort(
      (a, b) =>
        rank[a.priority] - rank[b.priority] ||
        new Date(a.lastContactAt ?? 0).getTime() -
          new Date(b.lastContactAt ?? 0).getTime(),
    )
    .slice(0, MAX_REMINDERS)
}

const signedDealVolume = (c: Contract) =>
  c.type === 'rent' ? (c.deposit ?? 0) + (c.rent ?? 0) : c.price ?? 0

/** Build the dashboard bundle from the live mock data, restricted to the
 *  current user's scope (`agentIds === null` → unrestricted / admin). */
function buildDashboard(agentIds: string[] | null): DashboardData {
  const inScope = (id: string | undefined) =>
    agentIds === null || (id != null && agentIds.includes(id))

  const customers = mockCustomers.filter((c) => inScope(c.assignedAgentId))
  const properties = mockProperties.filter((p) => inScope(p.agentId))
  const signed = mockContracts.filter(
    (c) => c.status === CONTRACT_STATUS.SIGNED && inScope(c.agentId),
  )

  // Funnel — cumulative reach of each pipeline stage.
  const visitStages: PipelineStage[] = [
    PIPELINE_STAGE.VISIT,
    PIPELINE_STAGE.NEGOTIATE,
    PIPELINE_STAGE.CONTRACT,
  ]
  const offerStages: PipelineStage[] = [
    PIPELINE_STAGE.NEGOTIATE,
    PIPELINE_STAGE.CONTRACT,
  ]
  const reachedVisit = customers.filter((c) =>
    visitStages.includes(c.stage),
  ).length
  const reachedOffer = customers.filter((c) =>
    offerStages.includes(c.stage),
  ).length
  const reachedDeal = customers.filter(
    (c) => c.stage === PIPELINE_STAGE.CONTRACT,
  ).length

  const funnel: FunnelStage[] = [
    { key: 'leads', value: customers.length },
    { key: 'visits', value: reachedVisit },
    { key: 'offers', value: reachedOffer },
    { key: 'deals', value: reachedDeal },
  ]

  const activeFiles = properties.filter(
    (p) => p.status === LISTING_STATUS.ACTIVE,
  ).length

  // Monthly listings (by createdAt) vs. signed contracts (by signedAt).
  const buckets = new Map<string, { files: number; contracts: number }>()
  const bump = (key: string, field: 'files' | 'contracts') => {
    const b = buckets.get(key) ?? { files: 0, contracts: 0 }
    b[field] += 1
    buckets.set(key, b)
  }
  for (const p of properties) bump(p.createdAt.slice(0, 7), 'files')
  for (const c of signed) bump(c.signedAt.slice(0, 7), 'contracts')
  const progress: ProgressPoint[] = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ month: `${key}-01T00:00:00Z`, ...v }))

  // Team — advisors in scope (all for admin), with their production.
  const teamAgents =
    agentIds === null
      ? mockAgents
      : mockAgents.filter((a) => agentIds.includes(a.id))
  const team: TeamMember[] = teamAgents.map((a) => {
    const deals = signed.filter((c) => c.agentId === a.id).length
    const assigned = mockCustomers.filter(
      (c) => c.assignedAgentId === a.id,
    ).length
    return {
      id: a.id,
      name: a.name,
      activeFiles: properties.filter(
        (p) => p.agentId === a.id && p.status === LISTING_STATUS.ACTIVE,
      ).length,
      deals,
      conversion: assigned ? deals / assigned : 0,
    }
  })

  const totalRevenue = signed.reduce(
    (sum, c) => sum + computeCommission(c).subtotal,
    0,
  )
  const totalDeals = signed.length
  const manager: ManagerKpis = {
    totalRevenue,
    totalDeals,
    activeAgents: teamAgents.length,
    avgDealSize: totalDeals
      ? Math.round(signed.reduce((s, c) => s + signedDealVolume(c), 0) / totalDeals)
      : 0,
  }

  return {
    activeFiles,
    funnel,
    reminders: buildReminders(customers),
    progress,
    team,
    manager,
  }
}

/** Query keys for the dashboard bundle. Mutations elsewhere in the CRM
 *  (pipeline stage moves, contracts, approvals, property changes) invalidate
 *  `dashboardKeys.all` so the داشبورد reflects every change the moment it
 *  happens — the funnel, today's follow-ups and KPIs all stay in sync. */
export const dashboardKeys = {
  all: ['dashboard'] as const,
}

export function useDashboardData() {
  const { agentIds } = useDataScope()
  return useQuery({
    queryKey: [...dashboardKeys.all, agentIds],
    queryFn: async () => {
      if (USE_MOCK) return mockDelay(buildDashboard(agentIds))
      const { data } = await client.get<DashboardData>('/dashboard', {
        params: { agentIds: agentIds ?? undefined },
      })
      return data
    },
    staleTime: 1000 * 60 * 2,
  })
}
