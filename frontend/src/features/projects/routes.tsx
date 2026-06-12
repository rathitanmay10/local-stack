import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects',
  component: () => <div className="text-ink-muted">projects coming soon.</div>,
})

export const projectsRoutes = [projectsRoute]
