import { useQuery } from '@tanstack/react-query'

import { api } from '@/shared/api/client'
import type { DashboardData } from '@/shared/api/types'

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/dashboard/'),
  })
}
