import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const filesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/files',
  component: () => <div className="text-ink-muted">files coming soon.</div>,
})

export const filesRoutes = [filesRoute]
