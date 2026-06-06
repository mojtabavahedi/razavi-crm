import { useQuery } from '@tanstack/react-query'
import { propertiesService } from '@/services/properties.service'
import type { CustomerRequirement } from '../types/customer.types'
import { matchProperties } from '../utils/matchProperties'

/** Smart Matching: pull the property bank and rank it against the customer's
 *  requirement. Scoring runs client-side so it works against the mock data and
 *  any future backend list endpoint alike. */
export function useSmartMatches(requirement: CustomerRequirement | undefined) {
  return useQuery({
    queryKey: ['smart-matches', requirement],
    enabled: Boolean(requirement),
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      // Pull a generous page so the ranking sees the whole bank.
      const res = await propertiesService.getAll({ perPage: 200 })
      return matchProperties(res.data, requirement as CustomerRequirement)
    },
  })
}
