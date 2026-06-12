import { AlertCircle, CheckSquare, FileText, FolderOpen, Paperclip } from 'lucide-react'

import { Card, CardTitle } from '@/shared/ui/card'
import { Spinner } from '@/shared/ui/spinner'
import { cn } from '@/shared/lib/utils'
import { formatDate, formatDateTime } from '@/shared/lib/utils'
import type { Task, ActivityEntry } from '@/shared/api/types'

import { useDashboard } from '../api'

const PRIORITY_CLASSES: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-zinc-100 text-zinc-600',
}

function priorityLabel(priority: string): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1)
}

function actionToReadable(action: string): string {
  return action.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

interface CountCardProps {
  label: string
  value: number
  icon: React.ReactNode
}

function CountCard({ label, value, icon }: CountCardProps) {
  return (
    <Card className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-ink-muted">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-bold text-ink">{value}</p>
    </Card>
  )
}

interface TaskRowProps {
  task: Task
  overdue?: boolean
}

function TaskRow({ task, overdue = false }: TaskRowProps) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span
        className={cn(
          'rounded px-1.5 py-0.5 text-xs font-medium',
          PRIORITY_CLASSES[task.priority] ?? 'bg-zinc-100 text-zinc-600',
        )}
      >
        {priorityLabel(task.priority)}
      </span>
      <span className="flex-1 truncate text-sm text-ink">{task.title}</span>
      {task.deadline != null && (
        <span className={cn('text-xs', overdue ? 'font-semibold text-red-600' : 'text-ink-muted')}>
          {formatDate(task.deadline)}
        </span>
      )}
    </div>
  )
}

interface ActivityRowProps {
  entry: ActivityEntry
}

function ActivityRow({ entry }: ActivityRowProps) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="flex-1 truncate text-sm text-ink">{actionToReadable(entry.action)}</span>
      <span className="text-xs text-ink-muted">{formatDateTime(entry.created_at)}</span>
    </div>
  )
}

export function DashboardPage() {
  const { data, isLoading, isError } = useDashboard()

  if (isLoading) return <Spinner />

  if (isError || data == null) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-red-600">
        <AlertCircle className="h-4 w-4" />
        Failed to load dashboard data.
      </div>
    )
  }

  const { counts, overdue_tasks, due_today, recent_activity } = data

  const focusTasks = [
    ...overdue_tasks.map((t) => ({ task: t, overdue: true })),
    ...due_today.map((t) => ({ task: t, overdue: false })),
  ]

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-bold text-ink">Dashboard</h1>

      {/* Counts row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <CountCard
          label="Notes"
          value={counts.notes}
          icon={<FileText className="h-4 w-4" />}
        />
        <CountCard
          label="Files"
          value={counts.files}
          icon={<Paperclip className="h-4 w-4" />}
        />
        <CountCard
          label="Open Tasks"
          value={counts.tasks_open}
          icon={<CheckSquare className="h-4 w-4" />}
        />
        <CountCard
          label="Done Tasks"
          value={counts.tasks_done}
          icon={<CheckSquare className="h-4 w-4" />}
        />
        <CountCard
          label="Projects"
          value={counts.projects}
          icon={<FolderOpen className="h-4 w-4" />}
        />
      </div>

      {/* Today's Focus */}
      <Card>
        <CardTitle>Today's Focus</CardTitle>
        {focusTasks.length === 0 ? (
          <p className="py-4 text-center text-sm text-ink-muted">
            Nothing due — clear runway.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {focusTasks.map(({ task, overdue }) => (
              <TaskRow key={task.id} task={task} overdue={overdue} />
            ))}
          </div>
        )}
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardTitle>Recent Activity</CardTitle>
        {recent_activity.length === 0 ? (
          <p className="py-4 text-center text-sm text-ink-muted">No recent activity.</p>
        ) : (
          <div className="divide-y divide-line">
            {recent_activity.map((entry) => (
              <ActivityRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
