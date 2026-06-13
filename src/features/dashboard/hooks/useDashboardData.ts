import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { USE_MOCK, mockDelay } from '@/services/mock'
import client from '@/services/api.client'
import { useDataScope } from '@/shared/hooks/useDataScope'
import {
  CONTRACT_STATUS,
  LISTING_STATUS,
  PIPELINE_STAGE,
  ROLE,
  isFullAccessRole,
  isFunnelStage,
  isRentLikeTransaction,
  stageProgress,
  type PipelineStage,
  type Role,
} from '@/types/enums'
import { useAuth } from '@/shared/hooks/useAuth'
import { isRequirementComplete } from '@/features/customers/utils/matchProperties'
import { matchedFilesCount } from '@/features/matching/utils/needsMatch'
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
  /** How far the customer has progressed through the funnel (0–100), shown when
   *  the advisor clicks the follow-up (#8). */
  progress: number
  /** Manual priority a supervisor assigned (فوری/متوسط/عادی), shown to the
   *  advisor on their own follow-up list (#13). */
  priority?: 'high' | 'medium' | 'low'
  /** Last logged contact (ISO) — undefined when never contacted. */
  lastContactAt?: string
}

/** A customer-level follow-up under an advisor — with funnel progress and the
 *  manual priority a supervisor can set (#13). */
export interface FollowupCustomer {
  id: string
  name: string
  stage: PipelineStage
  progress: number
  priority?: 'high' | 'medium' | 'low'
}

/** Per-advisor follow-up node for the admin/senior follow-ups menu. Nodes nest
 *  by the org chart (a senior carries their agents as `reports`) so the menu
 *  reads top-down by role (#16). `openCount` is this advisor's own open
 *  requests; `teamOpenCount` includes their reports. */
export interface AdvisorFollowups {
  agentId: string
  agentName: string
  openCount: number
  teamOpenCount: number
  customers: FollowupCustomer[]
  reports: AdvisorFollowups[]
}

export interface ProgressPoint {
  /** First day of the month as an ISO date — the chart localizes the label. */
  month: string
  files: number
  contracts: number
}

/** One of an advisor's customers, shown when their team row is expanded. */
export interface TeamCustomer {
  id: string
  name: string
  stage: PipelineStage
  /** 0–100 progress of this customer through the funnel. */
  progress: number
}

export interface TeamMember {
  id: string
  name: string
  activeFiles: number
  /** Total files owned by the advisor (any status) — denominator for «از کل». */
  totalFiles: number
  deals: number
  conversion: number
  /** Average funnel progress (درصد پیشرفت) across this advisor's customers. */
  progress: number
  /** Per-customer breakdown for the expandable detail row. */
  customers: TeamCustomer[]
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
  /** «درخواست‌های باز» = customers who announced their need (registered stage,
   *  complete requirement) (#7). */
  openRequests: number
  /** «فایل‌های مناسب با مشتری» — customers sitting in the matched-file pipeline
   *  column (#7). */
  matchedFiles: number
  /** «مذاکرات امروز» — customers in the negotiate pipeline column (#7). */
  todayNegotiations: number
  /** «سیستم تطبیق نیاز» — number of free files the needs-matching system pairs
   *  with at least one registered customer (count of matched ملک‌ها). */
  needsMatchFiles: number
  funnel: FunnelStage[]
  reminders: Reminder[]
  /** Per-advisor open-request follow-ups for admin/senior (requirement #14). */
  followups: AdvisorFollowups[]
  progress: ProgressPoint[]
  team: TeamMember[]
  manager: ManagerKpis
}

const MAX_REMINDERS = 6

/** Today's follow-ups (پیگیری‌های امروز), derived live from the pipeline so the
 *  list always mirrors the قیف فروش: every open customer yields one follow-up
 *  tied to its current stage. Auto-prioritization has been removed (requirement
 *  #14) — the list is ordered by the oldest contact first (longest waiting). */
function buildReminders(customers: Customer[]): Reminder[] {
  if (customers.length === 0) return []

  return customers
    .map((c) => ({
      id: c.id,
      customer: c.fullName,
      stage: c.stage,
      progress: stageProgress(c.stage),
      priority: c.followupPriority,
      lastContactAt: c.lastContactAt,
    }))
    // Supervisor-set priority first (فوری → عادی), then oldest contact.
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 } as const
      const pa = a.priority ? rank[a.priority] : 3
      const pb = b.priority ? rank[b.priority] : 3
      return (
        pa - pb ||
        new Date(a.lastContactAt ?? 0).getTime() -
          new Date(b.lastContactAt ?? 0).getTime()
      )
    })
    .slice(0, MAX_REMINDERS)
}

/** Group open requests (customers not yet at the contract stage) by their owning
 *  advisor and nest them by the org chart (senior → their agents → customers) so
 *  the follow-ups menu reads top-down by role (#16). Each customer carries its
 *  funnel progress and the manual priority a supervisor set (#13). */
function buildFollowups(
  customers: Customer[],
  agents: { id: string; name: string; managerId?: string }[],
): AdvisorFollowups[] {
  const ids = new Set(agents.map((a) => a.id))
  const nodeOf = (a: (typeof agents)[number]): AdvisorFollowups => {
    const open = customers.filter(
      (c) => c.assignedAgentId === a.id && c.stage !== PIPELINE_STAGE.CONTRACT,
    )
    return {
      agentId: a.id,
      agentName: a.name,
      openCount: open.length,
      teamOpenCount: open.length,
      customers: open.map((c) => ({
        id: c.id,
        name: c.fullName,
        stage: c.stage,
        progress: stageProgress(c.stage),
        priority: c.followupPriority,
      })),
      reports: [],
    }
  }

  const nodes = new Map(agents.map((a) => [a.id, nodeOf(a)]))
  const roots: AdvisorFollowups[] = []
  for (const a of agents) {
    const node = nodes.get(a.id)!
    // Nest under the manager when the manager is also in view; otherwise it's a
    // top-level entry (a senior, or a standalone agent).
    if (a.managerId && ids.has(a.managerId) && a.managerId !== a.id) {
      nodes.get(a.managerId)!.reports.push(node)
    } else {
      roots.push(node)
    }
  }

  // Roll up team totals and drop empty branches.
  const rollUp = (n: AdvisorFollowups): number => {
    n.teamOpenCount =
      n.openCount + n.reports.reduce((s, r) => s + rollUp(r), 0)
    return n.teamOpenCount
  }
  roots.forEach(rollUp)

  const prune = (list: AdvisorFollowups[]): AdvisorFollowups[] =>
    list
      .map((n) => ({ ...n, reports: prune(n.reports) }))
      .filter((n) => n.teamOpenCount > 0)
      .sort((a, b) => b.teamOpenCount - a.teamOpenCount)

  return prune(roots)
}

const signedDealVolume = (c: Contract) =>
  isRentLikeTransaction(c.type) ? (c.deposit ?? 0) + (c.rent ?? 0) : c.price ?? 0

/** Inclusive ISO date range (yyyy-mm-dd) for the office KPIs filter. */
export interface DashboardRange {
  from: string
  to: string
}

/** Build the dashboard bundle from the live mock data, restricted to the
 *  current user's scope (`agentIds === null` → unrestricted / admin). An
 *  optional `range` narrows the office KPIs (شاخص‌های کل دفتر) by signing date. */
interface DashboardViewer {
  role: Role
  id: string
}

function buildDashboard(
  agentIds: string[] | null,
  viewer: DashboardViewer | null,
  range?: DashboardRange,
): DashboardData {
  const inScope = (id: string | undefined) =>
    agentIds === null || (id != null && agentIds.includes(id))

  // Files the viewer SEES in their «ملک‌ها» section (drives the «ملک‌های فعال»
  // stat and the «ملک آزاد» count so the dashboard matches the funnel #4/#5):
  // full access + a plain agent see all; a senior is scoped to own + team. An
  // agent's value cap applies.
  const fullAccess = viewer ? isFullAccessRole(viewer.role) : true
  const isAgent = viewer?.role === ROLE.AGENT
  const cap = isAgent
    ? mockAgents.find((a) => a.id === viewer?.id)?.maxFileValue
    : undefined
  const visibleProperties = mockProperties.filter((p) => {
    if (cap != null) {
      const value = p.price || (p.deposit ?? 0) + (p.rent ?? 0)
      if (value > cap) return false
    }
    if (fullAccess || isAgent) return true
    if (p.assignedToAll) return true
    const owners = new Set<string>()
    if (p.agentId) owners.add(p.agentId)
    for (const id of p.assignedAgentIds ?? []) owners.add(id)
    return (agentIds ?? []).some((id) => owners.has(id))
  })

  // Pre-funnel «ثبت اولیه» registrations are excluded from the funnel, reminders
  // and follow-ups — they only enter once moved into «درخواست باز».
  const customers = mockCustomers.filter(
    (c) => inScope(c.assignedAgentId) && isFunnelStage(c.stage),
  )
  const properties = mockProperties.filter((p) => inScope(p.agentId))
  const signed = mockContracts.filter(
    (c) => c.status === CONTRACT_STATUS.SIGNED && inScope(c.agentId),
  )
  // Office KPIs honor the optional date range (filtered by signing date).
  const rangedSigned = range
    ? signed.filter((c) => {
        const day = c.signedAt.slice(0, 10)
        return day >= range.from && day <= range.to
      })
    : signed

  // «بازدیدها» = customers currently sitting in the بازدید stage of the funnel.
  const atVisit = customers.filter(
    (c) => c.stage === PIPELINE_STAGE.VISIT,
  ).length
  const reachedDeal = customers.filter(
    (c) => c.stage === PIPELINE_STAGE.CONTRACT,
  ).length

  // «مذاکرات امروز» = customers sitting in the مذاکره column (#7).
  const todayNegotiations = customers.filter(
    (c) => c.stage === PIPELINE_STAGE.NEGOTIATE,
  ).length
  // «فایل‌های مناسب با مشتری» card = customers sitting in the matched-file
  // pipeline column (#7).
  const matchedFiles = customers.filter(
    (c) => c.stage === PIPELINE_STAGE.MATCHED_FILE,
  ).length

  // «ملک‌های فعال» stat = active files the viewer sees in «ملک‌ها» (#7).
  const activeFiles = visibleProperties.filter(
    (p) => p.status === LISTING_STATUS.ACTIVE,
  ).length

  // «درخواست‌های باز» = customers who announced their need (registered stage with
  // a complete requirement). Half-filled requests are excluded (#7).
  const openRequests = customers.filter(
    (c) =>
      c.stage === PIPELINE_STAGE.REGISTERED &&
      isRequirementComplete(c.requirement),
  ).length

  // Funnel top («ملک‌های فرآیند فروش») = number of distinct property files that
  // have at least one customer at any board stage of the sales process (every
  // ملک present in the pipeline counts once, regardless of how many customers
  // pursue it).
  const pipelineProperties = new Set(
    customers
      .filter(
        (c) =>
          c.stage !== PIPELINE_STAGE.REGISTERED && Boolean(c.matchedPropertyId),
      )
      .map((c) => c.matchedPropertyId as string),
  ).size

  // «سیستم تطبیق نیاز» card = free files the needs-matching system pairs with at
  // least one registered customer — e.g. 3 files matched to 10 customers ⇒ «۳».
  const matchingFiles = matchedFilesCount(visibleProperties, customers)

  const funnel: FunnelStage[] = [
    { key: 'leads', value: pipelineProperties },
    // «بازدیدها» = customers currently in the بازدید stage (#7).
    { key: 'visits', value: atVisit },
    // «مذاکره» mirrors the negotiate column exactly (#7).
    { key: 'offers', value: todayNegotiations },
    { key: 'deals', value: reachedDeal },
  ]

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
    const agentCustomers = mockCustomers.filter(
      (c) => c.assignedAgentId === a.id && isFunnelStage(c.stage),
    )
    const assigned = agentCustomers.length
    const customers: TeamCustomer[] = agentCustomers.map((c) => ({
      id: c.id,
      name: c.fullName,
      stage: c.stage,
      progress: stageProgress(c.stage),
    }))
    const progress = customers.length
      ? Math.round(
          customers.reduce((s, c) => s + c.progress, 0) / customers.length,
        )
      : 0
    const agentFiles = properties.filter((p) => p.agentId === a.id)
    return {
      id: a.id,
      name: a.name,
      activeFiles: agentFiles.filter(
        (p) => p.status === LISTING_STATUS.ACTIVE,
      ).length,
      totalFiles: agentFiles.length,
      deals,
      conversion: assigned ? deals / assigned : 0,
      progress,
      customers,
    }
  })

  const totalRevenue = rangedSigned.reduce(
    (sum, c) => sum + computeCommission(c).subtotal,
    0,
  )
  const totalDeals = rangedSigned.length
  const manager: ManagerKpis = {
    totalRevenue,
    totalDeals,
    activeAgents: teamAgents.length,
    avgDealSize: totalDeals
      ? Math.round(
          rangedSigned.reduce((s, c) => s + signedDealVolume(c), 0) / totalDeals,
        )
      : 0,
  }

  return {
    activeFiles,
    openRequests,
    matchedFiles,
    todayNegotiations,
    needsMatchFiles: matchingFiles,
    funnel,
    reminders: buildReminders(customers),
    followups: buildFollowups(customers, teamAgents),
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

export function useDashboardData(range?: DashboardRange) {
  const { agentIds } = useDataScope()
  const { user } = useAuth()
  const viewer = user ? { role: user.role, id: user.id } : null
  return useQuery({
    queryKey: [...dashboardKeys.all, agentIds, user?.id, range?.from, range?.to],
    queryFn: async () => {
      if (USE_MOCK) return mockDelay(buildDashboard(agentIds, viewer, range))
      const { data } = await client.get<DashboardData>('/dashboard', {
        params: {
          agentIds: agentIds ?? undefined,
          from: range?.from,
          to: range?.to,
        },
      })
      return data
    },
    staleTime: 1000 * 60 * 2,
    // Keep showing the previous KPIs while a new date range loads, so changing
    // the office-KPI dates doesn't blank/refresh the whole dashboard (#19).
    placeholderData: keepPreviousData,
  })
}
