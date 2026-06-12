import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'

import { FileListPage } from './components/file-list'

const filesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/files',
  component: FileListPage,
})

export const filesRoutes = [filesRoute]
