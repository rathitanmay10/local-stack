import { Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

import { useCreateWorkspace } from './api'
import { useWorkspace } from './workspace-context'

export function WorkspaceSwitcher() {
  const { workspaces, active, switchTo } = useWorkspace()
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const createWorkspace = useCreateWorkspace()

  function handleCreate() {
    if (!name.trim()) return
    createWorkspace.mutate(
      { name: name.trim() },
      {
        onSuccess: (workspace) => {
          switchTo(workspace.id)
          setCreateOpen(false)
          setName('')
        },
      },
    )
  }

  return (
    <div className="flex items-center gap-1">
      <select
        className="h-8 rounded-md border border-line bg-surface px-2 text-sm"
        value={active?.id ?? ''}
        onChange={(e) => switchTo(e.target.value)}
      >
        {workspaces.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setCreateOpen(true)}
        aria-label="New workspace"
      >
        <Plus className="h-4 w-4" />
      </Button>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New workspace">
        <div className="space-y-3">
          <Input
            placeholder="Workspace name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          {createWorkspace.isError && (
            <p className="text-sm text-red-600">{createWorkspace.error.message}</p>
          )}
          <Button onClick={handleCreate} disabled={createWorkspace.isPending}>
            Create
          </Button>
        </div>
      </Modal>
    </div>
  )
}
