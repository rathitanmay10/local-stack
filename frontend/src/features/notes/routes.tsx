import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

const notesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/notes',
  component: () => <div className="text-ink-muted">notes coming soon.</div>,
})

export const notesRoutes = [notesRoute]
