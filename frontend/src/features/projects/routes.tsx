import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

import { ProjectDetailPage } from './components/project-detail'
import { ProjectListPage } from './components/project-list'

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects',
  component: ProjectListPage,
})

const projectDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects/$projectId',
  component: ProjectDetailPage,
})

export const projectsRoutes = [projectsRoute, projectDetailRoute]
