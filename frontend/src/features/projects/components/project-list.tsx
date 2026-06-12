import { useNavigate } from '@tanstack/react-router'
import { FolderOpen, Plus } from 'lucide-react'
import { useState } from 'react'

import { formatDate } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card, CardTitle } from '@/shared/ui/card'
import { Input, Textarea } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'
import { Spinner } from '@/shared/ui/spinner'

import { useCreateProject, useProjects } from '../api'

export function ProjectListPage() {
  const navigate = useNavigate()
  const { data: projects, isLoading } = useProjects()
  const createProject = useCreateProject()

  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  function openModal() {
    setName('')
    setDescription('')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
  }

  async function handleCreate() {
    if (!name.trim()) return
    await createProject.mutateAsync({ name: name.trim(), description: description.trim() || undefined })
    closeModal()
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Projects</h1>
        <Button onClick={openModal} size="sm">
          <Plus className="h-4 w-4" />
          New project
        </Button>
      </div>

      {isLoading ? (
        <Spinner />
      ) : !projects?.length ? (
        <div className="flex flex-col items-center gap-3 py-16 text-ink-muted">
          <FolderOpen className="h-10 w-10 opacity-40" />
          <p className="text-sm">No projects yet. Create your first one.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const doneGoals = project.goals.filter((g) => g.done).length
            const totalGoals = project.goals.length

            return (
              <Card
                key={project.id}
                className="cursor-pointer transition-shadow hover:shadow-md"
                onClick={() => navigate({ to: '/projects/$projectId', params: { projectId: project.id } })}
              >
                <CardTitle className="truncate">{project.name}</CardTitle>
                {project.description && (
                  <p className="mb-3 line-clamp-2 text-sm text-ink-muted">{project.description}</p>
                )}
                <div className="mt-auto flex items-center justify-between text-xs text-ink-muted">
                  {totalGoals > 0 ? (
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">
                      {doneGoals}/{totalGoals} goals
                    </span>
                  ) : (
                    <span />
                  )}
                  <span>Updated {formatDate(project.updated_at)}</span>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={closeModal} title="New project">
        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Name</label>
            <Input
              placeholder="Project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Description</label>
            <Textarea
              placeholder="Optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!name.trim() || createProject.isPending}
            >
              Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
