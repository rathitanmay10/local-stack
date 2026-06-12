import { ChevronLeft, ChevronRight, Lock } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { cn } from '@/shared/lib/utils'
import type { Task, TaskPriority, TaskStatus } from '@/shared/api/types'

// ─── Constants ───────────────────────────────────────────────────────────────

export const STATUS_ORDER: TaskStatus[] = ['inbox', 'planned', 'doing', 'review', 'done']

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low: 'bg-surface-muted text-ink-muted',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task
  onStatusChange: (task: Task, direction: 'back' | 'forward') => void
  onClick: (task: Task) => void
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TaskCard({ task, onStatusChange, onClick }: TaskCardProps) {
  const statusIdx = STATUS_ORDER.indexOf(task.status)
  const canGoBack = statusIdx > 0
  const canGoForward = statusIdx < STATUS_ORDER.length - 1

  const isOverdue =
    task.deadline !== null &&
    task.status !== 'done' &&
    new Date(task.deadline) < new Date()

  return (
    <Card
      className="cursor-pointer hover:border-accent/50 transition-colors"
      onClick={() => onClick(task)}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-ink leading-snug flex-1 min-w-0">
          {task.title}
        </span>
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
            PRIORITY_BADGE[task.priority],
          )}
        >
          {PRIORITY_LABEL[task.priority]}
        </span>
      </div>

      {/* Deadline */}
      {task.deadline && (
        <p
          className={cn(
            'mt-1.5 text-xs',
            isOverdue ? 'text-red-500 font-medium' : 'text-ink-muted',
          )}
        >
          {isOverdue ? '⚠ ' : ''}
          {new Date(task.deadline).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </p>
      )}

      {/* Blocked indicator */}
      {task.is_blocked && (
        <div className="mt-2 flex items-center gap-1 text-xs text-red-500">
          <Lock className="h-3 w-3" />
          <span>Blocked</span>
        </div>
      )}

      {/* Status arrows */}
      <div
        className="mt-3 flex justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={!canGoBack}
          style={{ visibility: canGoBack ? 'visible' : 'hidden' }}
          onClick={() => onStatusChange(task, 'back')}
          aria-label="Move backward"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={!canGoForward}
          style={{ visibility: canGoForward ? 'visible' : 'hidden' }}
          onClick={() => onStatusChange(task, 'forward')}
          aria-label="Move forward"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  )
}
