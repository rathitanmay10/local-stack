import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

import { cn } from '@/shared/lib/utils'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-md border border-line bg-surface px-3 text-sm',
        'placeholder:text-ink-muted focus:outline-2 focus:outline-accent',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm',
        'placeholder:text-ink-muted focus:outline-2 focus:outline-accent',
        className,
      )}
      {...props}
    />
  )
}
