import client from './api.client'
import { USE_MOCK, mockDelay } from './mock'
import { mockContracts } from './mock/contracts.mock'
import { mockProperties } from './mock/properties.mock'
import { mockAgents } from './mock/customers.mock'
import {
  CONTRACT_STATUS,
  LISTING_STATUS,
  isRentLikeTransaction,
} from '@/types/enums'
import {
  computeCommission,
  SENIOR_OVERRIDE_SHARE,
} from '@/features/contracts/utils/commission'
import type {
  AgentPerformance,
  CommissionSettlement,
  PropertyTypeBreakdown,
  RegionBreakdown,
  ReportRange,
  ReportsData,
  RevenuePoint,
} from '@/features/reports/types/report.types'
import type { Contract } from '@/features/contracts/types/contract.types'

/** Signed contracts whose date falls within the (inclusive) range. */
function inRange(range: ReportRange): Contract[] {
  return mockContracts.filter((c) => {
    if (c.status !== CONTRACT_STATUS.SIGNED) return false
    const day = c.signedAt.slice(0, 10)
    return day >= range.from && day <= range.to
  })
}

function dealVolume(c: Contract): number {
  return isRentLikeTransaction(c.type)
    ? (c.deposit ?? 0) + (c.rent ?? 0)
    : c.price ?? 0
}

/** The senior advisor managing a given advisor (from the org chart), if any. */
function managerOf(agentId: string): string | undefined {
  return mockAgents.find((a) => a.id === agentId)?.managerId
}

/** True if the advisor manages at least one other advisor (i.e. is a senior). */
function isSenior(agentId: string): boolean {
  return mockAgents.some((a) => a.managerId === agentId)
}

/** Build the full report bundle from the contract archive + property bank. */
function buildReports(range: ReportRange): ReportsData {
  const signed = inRange(range)

  const activeFiles = mockProperties.filter(
    (p) => p.status === LISTING_STATUS.ACTIVE,
  ).length

  const revenue = signed.reduce(
    (sum, c) => sum + computeCommission(c).subtotal,
    0,
  )
  const totalVolume = signed.reduce((sum, c) => sum + dealVolume(c), 0)
  const avgDealSize = signed.length
    ? Math.round(totalVolume / signed.length)
    : 0
  const rentContracts = signed.filter((c) => isRentLikeTransaction(c.type)).length
  const saleContracts = signed.length - rentContracts
  // Pending commission = every advisor's own share + senior override on team deals.
  const pendingCommission = signed.reduce((sum, c) => {
    const com = computeCommission(c)
    const override =
      isSenior(c.agentId) || !managerOf(c.agentId)
        ? 0
        : Math.round(com.subtotal * SENIOR_OVERRIDE_SHARE)
    return sum + com.agentShare + override
  }, 0)

  // Per-advisor production (performance) — own closed deals only.
  const byAgent = new Map<string, AgentPerformance>()
  for (const agent of mockAgents) {
    byAgent.set(agent.id, {
      agentId: agent.id,
      agentName: agent.name,
      contracts: 0,
      volume: 0,
      commission: 0,
    })
  }
  for (const c of signed) {
    const row = byAgent.get(c.agentId)
    if (!row) continue
    row.contracts += 1
    row.volume += dealVolume(c)
    row.commission += computeCommission(c).subtotal
  }
  const performance: AgentPerformance[] = [...byAgent.values()]
    .filter((r) => r.contracts > 0)
    .sort((a, b) => b.commission - a.commission)

  // Settlement — own share for everyone, plus override credited to the closing
  // advisor's senior. Seniors appear even with no direct deals of their own.
  const settle = new Map<
    string,
    Omit<CommissionSettlement, 'total'>
  >()
  for (const agent of mockAgents) {
    settle.set(agent.id, {
      agentId: agent.id,
      agentName: agent.name,
      isSenior: isSenior(agent.id),
      contracts: 0,
      ownShare: 0,
      overrideShare: 0,
    })
  }
  for (const c of signed) {
    const com = computeCommission(c)
    const own = settle.get(c.agentId)
    if (own) {
      own.contracts += 1
      own.ownShare += com.agentShare
    }
    const managerId = managerOf(c.agentId)
    if (managerId) {
      const sr = settle.get(managerId)
      if (sr) sr.overrideShare += Math.round(com.subtotal * SENIOR_OVERRIDE_SHARE)
    }
  }
  const settlement: CommissionSettlement[] = [...settle.values()]
    .map((r) => ({ ...r, total: r.ownShare + r.overrideShare }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total)

  // Bucket revenue + contract count + volume by calendar month.
  const buckets = new Map<
    string,
    { revenue: number; contracts: number; volume: number }
  >()
  for (const c of signed) {
    const key = c.signedAt.slice(0, 7) // yyyy-mm
    const bucket = buckets.get(key) ?? { revenue: 0, contracts: 0, volume: 0 }
    bucket.revenue += computeCommission(c).subtotal
    bucket.contracts += 1
    bucket.volume += dealVolume(c)
    buckets.set(key, bucket)
  }
  const revenuePoints: RevenuePoint[] = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({
      month: `${key}-01T00:00:00Z`,
      revenue: v.revenue,
      contracts: v.contracts,
      volume: v.volume,
    }))

  // Breakdown by property type (joined via the file bank) — نوع ملک.
  const typeMap = new Map<string, PropertyTypeBreakdown>()
  for (const c of signed) {
    const prop = mockProperties.find((p) => p.id === c.propertyId)
    const key = prop?.propertyType ?? 'unknown'
    const row =
      typeMap.get(key) ??
      ({ propertyType: key, contracts: 0, volume: 0, commission: 0 } as PropertyTypeBreakdown)
    row.contracts += 1
    row.volume += dealVolume(c)
    row.commission += computeCommission(c).subtotal
    typeMap.set(key, row)
  }
  const byPropertyType = [...typeMap.values()].sort(
    (a, b) => b.volume - a.volume,
  )

  // Breakdown by district (region) — منطقه.
  const regionMap = new Map<string, RegionBreakdown>()
  for (const c of signed) {
    const prop = mockProperties.find((p) => p.id === c.propertyId)
    const key = prop?.region ?? '—'
    const row =
      regionMap.get(key) ?? ({ region: key, contracts: 0, volume: 0 } as RegionBreakdown)
    row.contracts += 1
    row.volume += dealVolume(c)
    regionMap.set(key, row)
  }
  const byRegion = [...regionMap.values()].sort((a, b) => b.volume - a.volume)

  return {
    kpis: {
      activeFiles,
      signedContracts: signed.length,
      revenue,
      pendingCommission,
      totalVolume,
      avgDealSize,
      saleContracts,
      rentContracts,
    },
    performance,
    revenue: revenuePoints,
    settlement,
    byPropertyType,
    byRegion,
  }
}

export const reportsService = {
  async get(range: ReportRange): Promise<ReportsData> {
    if (USE_MOCK) return mockDelay(buildReports(range))
    const { data } = await client.get<ReportsData>('/reports', {
      params: range,
    })
    return data
  },
}
