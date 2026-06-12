import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'

import { getActiveWorkspaceId, setActiveWorkspaceId } from '@/shared/api/client'
import type { Workspace } from '@/shared/api/types'

import { useWorkspaces } from './api'

interface WorkspaceContextValue {
  workspaces: Workspace[]
  active: Workspace | null
  isLoading: boolean
  switchTo: (id: string) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { data: workspaces = [], isLoading } = useWorkspaces()
  const queryClient = useQueryClient()

  const activeId = getActiveWorkspaceId()
  const active = workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
  if (active && active.id !== activeId) setActiveWorkspaceId(active.id)

  const switchTo = useCallback(
    (id: string) => {
      setActiveWorkspaceId(id)
      // All workspace-scoped data is stale once the header changes
      queryClient.invalidateQueries()
    },
    [queryClient],
  )

  const value = useMemo(
    () => ({ workspaces, active, isLoading, switchTo }),
    [workspaces, active, isLoading, switchTo],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return ctx
}
