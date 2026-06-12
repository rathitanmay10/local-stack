import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/search',
  component: () => <div className="text-ink-muted">search coming soon.</div>,
})

export const searchRoutes = [searchRoute]
