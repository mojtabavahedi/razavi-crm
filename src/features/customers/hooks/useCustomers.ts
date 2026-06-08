import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { customersService } from '@/services/customers.service'
import { useDataScope } from '@/shared/hooks/useDataScope'
import type { CustomerFilters } from '../types/customer.types'

export const customerKeys = {
  all: ['customers'] as const,
  list: (filters: CustomerFilters) => ['customers', 'list', filters] as const,
  detail: (id: string) => ['customers', 'detail', id] as const,
  interactions: (id: string) => ['customers', id, 'interactions'] as const,
  sms: (id: string) => ['customers', id, 'sms'] as const,
  history: (phone: string) => ['customers', 'history', phone] as const,
  agents: ['agents'] as const,
}

/** Look up a returning customer's history by phone (for auto-fill). Disabled
 *  until the phone looks complete (11 digits). */
export function useCustomerHistory(phone: string | undefined) {
  const ready = Boolean(phone && /^0?9\d{9}$/.test(phone))
  return useQuery({
    queryKey: customerKeys.history(phone ?? ''),
    queryFn: () => customersService.lookupHistory(phone as string),
    enabled: ready,
    staleTime: 1000 * 60 * 5,
  })
}

/** Fetch + cache the filtered customer list. */
export function useCustomers(filters: CustomerFilters) {
  return useQuery({
    queryKey: customerKeys.list(filters),
    queryFn: () => customersService.getAll(filters),
    staleTime: 1000 * 60 * 5,
  })
}

/** Fetch a single customer by id. */
export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.detail(id ?? ''),
    queryFn: () => customersService.getById(id as string),
    enabled: Boolean(id),
  })
}

/** The list of advisors for assignment selects and the pipeline filter. */
export function useAgents() {
  return useQuery({
    queryKey: customerKeys.agents,
    queryFn: () => customersService.getAgents(),
    staleTime: 1000 * 60 * 30,
  })
}

/** Advisors the current user is allowed to see/assign — the full list for an
 *  admin, otherwise just the user's own scope (self + team). Used by filter
 *  dropdowns and assignment selects so a scoped user can't pick others. */
export function useScopedAgents() {
  const query = useAgents()
  const { agentIds } = useDataScope()
  const data = useMemo(() => {
    const all = query.data ?? []
    if (agentIds === null) return all
    const allowed = new Set(agentIds)
    return all.filter((a) => allowed.has(a.id))
  }, [query.data, agentIds])
  return { ...query, data }
}
