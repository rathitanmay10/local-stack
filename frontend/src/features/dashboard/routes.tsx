import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

import { DashboardPage } from './components/dashboard-page'

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DashboardPage,
})

export const dashboardRoutes = [indexRoute]
