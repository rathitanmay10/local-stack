import { Link, Outlet } from '@tanstack/react-router'
import {
  CheckSquare,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Search,
  StickyNote,
} from 'lucide-react'

import { CreateWorkspaceScreen } from '@/features/workspaces/create-workspace'
import { useWorkspace } from '@/features/workspaces/workspace-context'
import { WorkspaceSwitcher } from '@/features/workspaces/workspace-switcher'
import { Spinner } from '@/shared/ui/spinner'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/files', label: 'Files', icon: FileText },
  { to: '/search', label: 'Search', icon: Search },
] as const

export function RootLayout() {
  const { workspaces, isLoading } = useWorkspace()

  if (isLoading) return <Spinner className="mt-32" />
  if (workspaces.length === 0) return <CreateWorkspaceScreen />

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col border-r border-line bg-surface">
        <div className="flex h-14 items-center border-b border-line px-4 text-base font-bold">
          LocalStack
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
              activeProps={{ className: 'bg-accent-soft text-accent font-medium' }}
              activeOptions={{ exact: to === '/' }}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <WorkspaceSwitcher />
        </div>
      </aside>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
