import { useQuery } from '@tanstack/react-query'

import { api } from '@/shared/api/client'
import type { SearchResults } from '@/shared/api/types'

export function useSearch(q: string) {
  return useQuery<SearchResults>({
    queryKey: ['search', q],
    queryFn: () => api.get<SearchResults>(`/search/?q=${encodeURIComponent(q)}`),
    enabled: q.trim().length > 0,
  })
}
