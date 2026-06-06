import { useQuery } from '@tanstack/react-query'
import { propertiesService } from '@/services/properties.service'
import type { PropertyFilters } from '../types/property.types'

export const propertyKeys = {
  all: ['properties'] as const,
  list: (filters: PropertyFilters) => ['properties', 'list', filters] as const,
  detail: (id: string) => ['properties', 'detail', id] as const,
}

/** Fetch + cache the filtered property list. */
export function useProperties(filters: PropertyFilters) {
  return useQuery({
    queryKey: propertyKeys.list(filters),
    queryFn: () => propertiesService.getAll(filters),
    staleTime: 1000 * 60 * 5,
  })
}

/** Fetch a single property by id. */
export function useProperty(id: string | undefined) {
  return useQuery({
    queryKey: propertyKeys.detail(id ?? ''),
    queryFn: () => propertiesService.getById(id as string),
    enabled: Boolean(id),
  })
}
