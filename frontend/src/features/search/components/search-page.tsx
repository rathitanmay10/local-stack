import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import type { FileItem, Note, Project, Task } from '@/shared/api/types'
import { Card, CardTitle } from '@/shared/ui/card'
import { Spinner } from '@/shared/ui/spinner'
import { cn } from '@/shared/lib/utils'

import { useSearch } from '../api'

function noteSnippet(note: Note): string {
  return note.body.slice(0, 120)
}

function fileSnippet(file: FileItem): string {
  return file.extracted_text ? file.extracted_text.slice(0, 120) : file.original_name
}

function taskSnippet(task: Task): string {
  return task.description.slice(0, 120)
}

function projectSnippet(project: Project): string {
  return project.description.slice(0, 120)
}

interface SectionProps<T> {
  title: string
  items: T[]
  renderItem: (item: T) => React.ReactNode
}

function ResultSection<T>({ title, items, renderItem }: SectionProps<T>) {
  if (items.length === 0) return null
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      <div className="flex flex-col gap-2">
        {items.map((item) => renderItem(item))}
      </div>
    </section>
  )
}

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(query)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const { data, isLoading } = useSearch(debouncedQ)

  const hasResults =
    data &&
    (data.notes.length > 0 ||
      data.files.length > 0 ||
      data.tasks.length > 0 ||
      data.projects.length > 0)

  const showEmpty = debouncedQ.trim().length > 0 && !isLoading && !hasResults

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-xl font-semibold text-ink">Search</h1>

      <div className="mb-6">
        <input
          ref={inputRef}
          placeholder="Search notes, tasks, files, projects…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          className={cn(
            'h-9 w-full rounded-md border border-line bg-surface px-3 text-sm',
            'placeholder:text-ink-muted focus:outline-2 focus:outline-accent',
          )}
        />
      </div>

      {isLoading && debouncedQ.trim().length > 0 && <Spinner />}

      {showEmpty && (
        <p className="py-12 text-center text-sm text-ink-muted">
          No results for &ldquo;{debouncedQ}&rdquo;
        </p>
      )}

      {data && (
        <>
          <ResultSection
            title="Notes"
            items={data.notes}
            renderItem={(note) => (
              <Link key={note.id} to="/notes/$noteId" params={{ noteId: note.id }}>
                <Card className="cursor-pointer hover:border-accent">
                  <CardTitle>{note.title}</CardTitle>
                  {noteSnippet(note) && (
                    <p className="text-sm text-ink-muted line-clamp-2">{noteSnippet(note)}</p>
                  )}
                </Card>
              </Link>
            )}
          />

          <ResultSection
            title="Tasks"
            items={data.tasks}
            renderItem={(task) => (
              <Link key={task.id} to="/tasks">
                <Card className="cursor-pointer hover:border-accent">
                  <CardTitle>{task.title}</CardTitle>
                  {taskSnippet(task) && (
                    <p className="text-sm text-ink-muted line-clamp-2">{taskSnippet(task)}</p>
                  )}
                </Card>
              </Link>
            )}
          />

          <ResultSection
            title="Files"
            items={data.files}
            renderItem={(file) => (
              <Link key={file.id} to="/files">
                <Card className="cursor-pointer hover:border-accent">
                  <CardTitle>{file.original_name}</CardTitle>
                  {fileSnippet(file) !== file.original_name && (
                    <p className="text-sm text-ink-muted line-clamp-2">{fileSnippet(file)}</p>
                  )}
                </Card>
              </Link>
            )}
          />

          <ResultSection
            title="Projects"
            items={data.projects}
            renderItem={(project) => (
              <Link key={project.id} to="/projects/$projectId" params={{ projectId: project.id }}>
                <Card className="cursor-pointer hover:border-accent">
                  <CardTitle>{project.name}</CardTitle>
                  {projectSnippet(project) && (
                    <p className="text-sm text-ink-muted line-clamp-2">{projectSnippet(project)}</p>
                  )}
                </Card>
              </Link>
            )}
          />
        </>
      )}
    </div>
  )
}
