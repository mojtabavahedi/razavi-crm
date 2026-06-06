import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { reportsService } from '@/services/reports.service'
import type { ReportRange } from '../types/report.types'

export const reportKeys = {
  all: ['reports'] as const,
  range: (range: ReportRange) => ['reports', range] as const,
}

/** Fetch + cache the report bundle for a date range. Keeps the previous data
 *  visible while a new range loads to avoid chart flicker. */
export function useReports(range: ReportRange) {
  return useQuery({
    queryKey: reportKeys.range(range),
    queryFn: () => reportsService.get(range),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  })
}
