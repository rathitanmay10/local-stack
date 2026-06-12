import { createRouter } from '@tanstack/react-router'

import { dashboardRoutes } from '@/features/dashboard/routes'
import { filesRoutes } from '@/features/files/routes'
import { notesRoutes } from '@/features/notes/routes'
import { projectsRoutes } from '@/features/projects/routes'
import { searchRoutes } from '@/features/search/routes'
import { tasksRoutes } from '@/features/tasks/routes'

import { rootRoute } from './root-route'

const routeTree = rootRoute.addChildren([
  ...dashboardRoutes,
  ...notesRoutes,
  ...tasksRoutes,
  ...projectsRoutes,
  ...filesRoutes,
  ...searchRoutes,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
