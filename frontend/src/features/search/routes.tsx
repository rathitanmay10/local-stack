import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

import { SearchPage } from './components/search-page'

const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/search',
  component: SearchPage,
})

export const searchRoutes = [searchRoute]
