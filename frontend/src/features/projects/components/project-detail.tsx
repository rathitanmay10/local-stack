import { useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2, Circle, Clock, Edit2, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { formatDate, formatDateTime } from '@/shared/lib/utils'
import type { Goal, TaskStatus } from '@/shared/api/types'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input, Textarea } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'
import { Spinner } from '@/shared/ui/spinner'

import {
  useDeleteProject,
  useProject,
  useProjectTasks,
  useProjectTimeline,
  useUpdateProject,
} from '../api'

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  planned: 'Planned',
  doing: 'Doing',
  review: 'Review',
  done: 'Done',
}

const STATUS_COLORS: Record<TaskStatus, string> = {
  inbox: 'bg-surface-muted text-ink-muted',
  planned: 'bg-blue-100 text-blue-700',
  doing: 'bg-yellow-100 text-yellow-700',
  review: 'bg-purple-100 text-purple-700',
  done: 'bg-green-100 text-green-700',
}

function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function ProjectDetailPage() {
  const { projectId } = useParams({ from: '/projects/$projectId' })
  const navigate = useNavigate()

  const { data: project, isLoading } = useProject(projectId)
  const { data: tasks } = useProjectTasks(projectId)
  const { data: timeline } = useProjectTimeline(projectId)
  const updateProject = useUpdateProject()
  const deleteProject = useDeleteProject()

  // Edit name/description modal
  const [editOpen, setEditOpen] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')

  // Add goal input
  const [newGoalTitle, setNewGoalTitle] = useState('')

  // Delete confirm
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  if (isLoading) return <Spinner />
  if (!project) return <p className="p-8 text-ink-muted">Project not found.</p>

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function openEdit() {
    setEditName(project!.name)
    setEditDesc(project!.description)
    setEditOpen(true)
  }

  async function handleSaveEdit() {
    if (!editName.trim()) return
    await updateProject.mutateAsync({
      id: projectId,
      name: editName.trim(),
      description: editDesc.trim(),
    })
    setEditOpen(false)
  }

  async function handleToggleGoal(index: number) {
    const updated: Goal[] = project!.goals.map((g, i) =>
      i === index ? { ...g, done: !g.done } : g,
    )
    await updateProject.mutateAsync({ id: projectId, goals: updated })
  }

  async function handleAddGoal() {
    if (!newGoalTitle.trim()) return
    const updated: Goal[] = [...project!.goals, { title: newGoalTitle.trim(), done: false }]
    await updateProject.mutateAsync({ id: projectId, goals: updated })
    setNewGoalTitle('')
  }

  async function handleRemoveGoal(index: number) {
    const updated: Goal[] = project!.goals.filter((_, i) => i !== index)
    await updateProject.mutateAsync({ id: projectId, goals: updated })
  }

  async function handleDelete() {
    await deleteProject.mutateAsync(projectId)
    navigate({ to: '/projects' })
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  const doneGoals = project.goals.filter((g) => g.done).length
  const totalGoals = project.goals.length

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Back */}
      <button
        className="mb-6 flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
        onClick={() => navigate({ to: '/projects' })}
      >
        <ArrowLeft className="h-4 w-4" />
        Projects
      </button>

      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-ink">{project.name}</h1>
          {project.description && (
            <p className="mt-1 text-sm text-ink-muted">{project.description}</p>
          )}
          <p className="mt-2 text-xs text-ink-muted">Updated {formatDate(project.updated_at)}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <Edit2 className="h-4 w-4" />
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Goals */}
      <section className="mb-8">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink">Goals</h2>
          {totalGoals > 0 && (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
              {doneGoals}/{totalGoals}
            </span>
          )}
        </div>

        {project.goals.length === 0 ? (
          <p className="text-sm text-ink-muted">No goals yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {project.goals.map((goal, i) => (
              <li
                key={i}
                className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2"
              >
                <button
                  className="shrink-0 text-ink-muted hover:text-accent"
                  onClick={() => handleToggleGoal(i)}
                  aria-label={goal.done ? 'Mark incomplete' : 'Mark complete'}
                >
                  {goal.done ? (
                    <CheckCircle2 className="h-4 w-4 text-accent" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>
                <span
                  className={`flex-1 text-sm ${goal.done ? 'text-ink-muted line-through' : 'text-ink'}`}
                >
                  {goal.title}
                </span>
                <button
                  className="shrink-0 text-ink-muted opacity-0 hover:text-red-600 group-hover:opacity-100"
                  onClick={() => handleRemoveGoal(i)}
                  aria-label="Remove goal"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex gap-2">
          <Input
            placeholder="Add a goal…"
            value={newGoalTitle}
            onChange={(e) => setNewGoalTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
            className="flex-1"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={handleAddGoal}
            disabled={!newGoalTitle.trim() || updateProject.isPending}
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
      </section>

      {/* Tasks */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-ink">Tasks</h2>
        {!tasks || tasks.length === 0 ? (
          <p className="text-sm text-ink-muted">No tasks linked to this project.</p>
        ) : (
          <ul className="space-y-1.5">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2"
              >
                <span className="flex-1 text-sm text-ink">{task.title}</span>
                <StatusBadge status={task.status} />
                {task.deadline && (
                  <span className="flex items-center gap-1 text-xs text-ink-muted">
                    <Clock className="h-3 w-3" />
                    {formatDate(task.deadline)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Timeline */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Timeline</h2>
        {!timeline || timeline.length === 0 ? (
          <p className="text-sm text-ink-muted">No activity yet.</p>
        ) : (
          <Card className="divide-y divide-line p-0">
            {timeline.map((entry) => (
              <div key={entry.id} className="flex items-start justify-between px-4 py-2.5">
                <span className="text-sm text-ink">{entry.action}</span>
                <span className="ml-4 shrink-0 text-xs text-ink-muted">
                  {formatDateTime(entry.created_at)}
                </span>
              </div>
            ))}
          </Card>
        )}
      </section>

      {/* Edit modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit project">
        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Name</label>
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Description</label>
            <Textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={!editName.trim() || updateProject.isPending}
            >
              Save
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirm modal */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete project"
      >
        <p className="mb-4 text-sm text-ink">
          Are you sure you want to delete <strong>{project.name}</strong>? This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            disabled={deleteProject.isPending}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}
