import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => <div className="text-ink-muted">Dashboard coming soon.</div>,
})

export const dashboardRoutes = [indexRoute]
