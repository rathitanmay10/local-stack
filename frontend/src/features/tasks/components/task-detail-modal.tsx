import { useState } from 'react'
import { X } from 'lucide-react'

import { Modal } from '@/shared/ui/modal'
import { Button } from '@/shared/ui/button'
import { Input, Textarea } from '@/shared/ui/input'
import { ApiError } from '@/shared/api/client'
import type { Task, TaskPriority } from '@/shared/api/types'
import {
  useUpdateTask,
  useDeleteTask,
  useAddDependency,
  useRemoveDependency,
} from '../api'

// ─── Constants ───────────────────────────────────────────────────────────────

const PRIORITY_OPTIONS: TaskPriority[] = ['low', 'medium', 'high', 'urgent']

// ─── Props ───────────────────────────────────────────────────────────────────

interface TaskDetailModalProps {
  task: Task
  allTasks: Task[]
  onClose: () => void
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TaskDetailModal({ task, allTasks, onClose }: TaskDetailModalProps) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(task.priority)
  const [deadline, setDeadline] = useState(
    task.deadline ? task.deadline.slice(0, 10) : '',
  )
  const [apiError, setApiError] = useState<string | null>(null)

  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const addDependency = useAddDependency()
  const removeDependency = useRemoveDependency()

  function handleSave() {
    setApiError(null)
    updateTask.mutate(
      {
        id: task.id,
        title,
        description,
        priority,
        deadline: deadline || null,
      },
      {
        onSuccess: onClose,
        onError: (err) => {
          setApiError(err instanceof ApiError ? err.message : String(err))
        },
      },
    )
  }

  function handleDelete() {
    if (!confirm('Delete this task?')) return
    deleteTask.mutate(task.id, { onSuccess: onClose })
  }

  function handleAddDep(depId: string) {
    setApiError(null)
    addDependency.mutate(
      { id: task.id, depId },
      {
        onError: (err) => {
          setApiError(err instanceof ApiError ? err.message : String(err))
        },
      },
    )
  }

  function handleRemoveDep(depId: string) {
    setApiError(null)
    removeDependency.mutate(
      { id: task.id, depId },
      {
        onError: (err) => {
          setApiError(err instanceof ApiError ? err.message : String(err))
        },
      },
    )
  }

  // Tasks that can be added as dependencies (exclude self and already-added)
  const availableDeps = allTasks.filter(
    (t) => t.id !== task.id && !task.depends_on_ids.includes(t.id),
  )

  // Current dependency tasks (resolve by id)
  const currentDeps = task.depends_on_ids
    .map((id) => allTasks.find((t) => t.id === id))
    .filter((t): t is Task => t !== undefined)

  return (
    <Modal open onClose={onClose} title="Task Details">
      <div className="space-y-4">
        {/* Title */}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
          />
        </div>

        {/* Description */}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Description</label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            rows={3}
          />
        </div>

        {/* Priority + Deadline row */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-ink-muted">Priority</label>
            <select
              className="h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-ink-muted">Deadline</label>
            <Input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
        </div>

        {/* Dependencies */}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Dependencies</label>
          {currentDeps.length === 0 ? (
            <p className="text-xs text-ink-muted">No dependencies</p>
          ) : (
            <ul className="mb-2 space-y-1">
              {currentDeps.map((dep) => (
                <li
                  key={dep.id}
                  className="flex items-center justify-between rounded-md border border-line px-3 py-1.5"
                >
                  <span className="text-sm text-ink truncate">{dep.title}</span>
                  <button
                    className="ml-2 shrink-0 text-ink-muted hover:text-red-500"
                    onClick={() => handleRemoveDep(dep.id)}
                    aria-label="Remove dependency"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {availableDeps.length > 0 && (
            <select
              className="h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleAddDep(e.target.value)
                e.target.value = ''
              }}
            >
              <option value="" disabled>
                Add dependency…
              </option>
              {availableDeps.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* API error */}
        {apiError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{apiError}</p>
        )}

        {/* Actions */}
        <div className="flex justify-between pt-1">
          <Button variant="danger" size="sm" onClick={handleDelete}>
            Delete
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={updateTask.isPending || !title.trim()}
            >
              Save
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
