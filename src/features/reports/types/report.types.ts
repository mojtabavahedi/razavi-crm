/** Date range for a report query (ISO `yyyy-mm-dd`, inclusive). */
export interface ReportRange {
  from: string
  to: string
}

/** Headline KPIs for the manager dashboard. */
export interface ReportKpis {
  /** Active listings in the property bank (فایل فعال). */
  activeFiles: number
  /** Contracts signed within the range (قراردادهای منعقدشده). */
  signedContracts: number
  /** Agency commission income within the range (درآمد ماهانه), in تومان. */
  revenue: number
  /** Advisor commission awaiting settlement (پورسانت آماده تسویه), in تومان. */
  pendingCommission: number
}

/** One advisor's performance over the range. */
export interface AgentPerformance {
  agentId: string
  agentName: string
  contracts: number
  /** Total deal volume (ارزش معاملات), in تومان. */
  volume: number
  /** Agency commission generated, in تومان. */
  commission: number
}

/** A point on the monthly revenue chart. */
export interface RevenuePoint {
  /** First day of the month as an ISO date — the chart localizes the label. */
  month: string
  revenue: number
  contracts: number
}

/** A settlement row — what the agency owes one advisor. */
export interface CommissionSettlement {
  agentId: string
  agentName: string
  /** True for a senior advisor (shows the override column). */
  isSenior: boolean
  /** Own signed contracts in range. */
  contracts: number
  /** Share from the advisor's own closed deals, in تومان. */
  ownShare: number
  /** Override earned on team members' deals (seniors only), in تومان. */
  overrideShare: number
  /** Total payable = ownShare + overrideShare, in تومان. */
  total: number
}

export interface ReportsData {
  kpis: ReportKpis
  performance: AgentPerformance[]
  revenue: RevenuePoint[]
  settlement: CommissionSettlement[]
}
