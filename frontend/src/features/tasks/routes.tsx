import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'
import { TaskBoardPage } from './components/task-board'

const tasksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  component: TaskBoardPage,
})

export const tasksRoutes = [tasksRoute]
