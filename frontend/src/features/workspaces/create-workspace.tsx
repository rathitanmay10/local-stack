import { useState } from 'react'

import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'

import { useCreateWorkspace } from './api'
import { useWorkspace } from './workspace-context'

export function CreateWorkspaceScreen() {
  const [name, setName] = useState('')
  const createWorkspace = useCreateWorkspace()
  const { switchTo } = useWorkspace()

  function handleCreate() {
    if (!name.trim()) return
    createWorkspace.mutate(
      { name: name.trim() },
      { onSuccess: (workspace) => switchTo(workspace.id) },
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-md p-8">
        <h1 className="mb-1 text-xl font-semibold">Welcome to LocalStack</h1>
        <p className="mb-6 text-sm text-ink-muted">
          Create your first workspace to get started. Everything stays on your machine.
        </p>
        <div className="space-y-3">
          <Input
            placeholder="Workspace name (e.g. Personal)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          {createWorkspace.isError && (
            <p className="text-sm text-red-600">{createWorkspace.error.message}</p>
          )}
          <Button
            className="w-full"
            onClick={handleCreate}
            disabled={createWorkspace.isPending || !name.trim()}
          >
            Create workspace
          </Button>
        </div>
      </Card>
    </div>
  )
}
