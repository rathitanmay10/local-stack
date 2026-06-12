import type { Job } from '@/shared/api/types'
import { cn } from '@/shared/lib/utils'

interface JobIndicatorProps {
  job: Job | undefined
}

export function JobIndicator({ job }: JobIndicatorProps) {
  if (!job) return null

  if (job.status === 'pending' || job.status === 'running') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
          'bg-accent-soft text-accent',
        )}
      >
        processing…
      </span>
    )
  }

  if (job.status === 'failed') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
          'bg-red-100 text-red-700',
        )}
      >
        failed
      </span>
    )
  }

  return null
}
