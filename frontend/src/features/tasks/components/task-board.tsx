import { useState } from 'react'
import { Plus } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { Input, Textarea } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'
import { ApiError } from '@/shared/api/client'
import type { Task, TaskPriority, TaskStatus } from '@/shared/api/types'
import { useTasks, useCreateTask, useChangeTaskStatus } from '../api'
import { TaskCard, STATUS_ORDER } from './task-card'
import { TaskDetailModal } from './task-detail-modal'

// ─── Constants ───────────────────────────────────────────────────────────────

const COLUMN_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  planned: 'Planned',
  doing: 'Doing',
  review: 'Review',
  done: 'Done',
}

const PRIORITY_OPTIONS: TaskPriority[] = ['low', 'medium', 'high', 'urgent']

// ─── Create Task Modal ────────────────────────────────────────────────────────

interface CreateTaskModalProps {
  onClose: () => void
}

function CreateTaskModal({ onClose }: CreateTaskModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [deadline, setDeadline] = useState('')
  const [error, setError] = useState<string | null>(null)

  const createTask = useCreateTask()

  function handleSubmit() {
    if (!title.trim()) return
    setError(null)
    createTask.mutate(
      {
        title: title.trim(),
        description: description || undefined,
        priority,
        deadline: deadline || undefined,
      },
      {
        onSuccess: onClose,
        onError: (err) => {
          setError(err instanceof ApiError ? err.message : String(err))
        },
      },
    )
  }

  return (
    <Modal open onClose={onClose} title="New Task">
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Title</label>
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit()
            }}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">Description</label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            rows={3}
          />
        </div>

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

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={createTask.isPending || !title.trim()}
          >
            Create
          </Button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Board Column ─────────────────────────────────────────────────────────────

interface BoardColumnProps {
  status: TaskStatus
  tasks: Task[]
  onStatusChange: (task: Task, direction: 'back' | 'forward') => void
  onCardClick: (task: Task) => void
  onNewTask: () => void
}

function BoardColumn({ status, tasks, onStatusChange, onCardClick, onNewTask }: BoardColumnProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Column header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink">{COLUMN_LABELS[status]}</span>
          <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-muted">
            {tasks.length}
          </span>
        </div>
        {status === 'inbox' && (
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onNewTask} aria-label="New task">
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Cards */}
      <div className="space-y-2">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onStatusChange={onStatusChange}
            onClick={onCardClick}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Task Board Page ──────────────────────────────────────────────────────────

export function TaskBoardPage() {
  const [showCreate, setShowCreate] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  const { data: tasks = [], isLoading } = useTasks()
  const changeStatus = useChangeTaskStatus()

  // Group tasks by status client-side
  const grouped: Record<TaskStatus, Task[]> = {
    inbox: [],
    planned: [],
    doing: [],
    review: [],
    done: [],
  }
  for (const task of tasks) {
    grouped[task.status].push(task)
  }

  function handleStatusChange(task: Task, direction: 'back' | 'forward') {
    const idx = STATUS_ORDER.indexOf(task.status)
    const next = direction === 'forward' ? STATUS_ORDER[idx + 1] : STATUS_ORDER[idx - 1]
    if (!next) return
    setStatusError(null)
    changeStatus.mutate(
      { id: task.id, status: next },
      {
        onError: (err) => {
          const msg = err instanceof ApiError ? err.message : String(err)
          setStatusError(msg)
        },
      },
    )
  }

  if (isLoading) return <Spinner />

  return (
    <div className="flex h-full flex-col overflow-hidden px-6 py-5">
      {/* Page header */}
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-ink">Tasks</h1>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* 409 / status-change error banner */}
      {statusError && (
        <div className="mb-4 flex items-center justify-between rounded-md bg-red-50 px-4 py-2 text-sm text-red-600">
          <span>{statusError}</span>
          <button
            className="ml-3 text-red-400 hover:text-red-600"
            onClick={() => setStatusError(null)}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {/* Kanban columns */}
      <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
        {STATUS_ORDER.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            tasks={grouped[status]}
            onStatusChange={handleStatusChange}
            onCardClick={(t) => setSelectedTask(t)}
            onNewTask={() => setShowCreate(true)}
          />
        ))}
      </div>

      {/* Create modal */}
      {showCreate && <CreateTaskModal onClose={() => setShowCreate(false)} />}

      {/* Detail modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          allTasks={tasks}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  )
}
