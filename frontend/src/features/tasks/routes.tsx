import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const tasksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  component: () => <div className="text-ink-muted">tasks coming soon.</div>,
})

export const tasksRoutes = [tasksRoute]
