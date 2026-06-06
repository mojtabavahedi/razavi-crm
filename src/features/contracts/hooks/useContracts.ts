import { useQuery } from '@tanstack/react-query'
import { contractsService } from '@/services/contracts.service'
import type { ContractFilters } from '../types/contract.types'

export const contractKeys = {
  all: ['contracts'] as const,
  list: (filters: ContractFilters) => ['contracts', 'list', filters] as const,
  detail: (id: string) => ['contracts', 'detail', id] as const,
}

/** Fetch + cache the filtered contract archive. */
export function useContracts(filters: ContractFilters) {
  return useQuery({
    queryKey: contractKeys.list(filters),
    queryFn: () => contractsService.getAll(filters),
    staleTime: 1000 * 60 * 5,
  })
}

/** Fetch a single contract by id. */
export function useContract(id: string | undefined) {
  return useQuery({
    queryKey: contractKeys.detail(id ?? ''),
    queryFn: () => contractsService.getById(id as string),
    enabled: Boolean(id),
  })
}
