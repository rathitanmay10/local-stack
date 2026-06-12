import { Loader2 } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

export function Spinner({ className }: { className?: string }) {
  return (
    <div className="flex justify-center p-8">
      <Loader2 className={cn('h-6 w-6 animate-spin text-ink-muted', className)} />
    </div>
  )
}
