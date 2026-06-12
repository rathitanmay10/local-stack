import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'

import { useNote, useUpdateNote, useDeleteNote } from '@/features/notes/api'
import { Button } from '@/shared/ui/button'
import { Input, Textarea } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'
import { formatDateTime } from '@/shared/lib/utils'

interface NoteDetailPageProps {
  noteId: string
}

export function NoteDetailPage({ noteId }: NoteDetailPageProps) {
  const { data: note, isLoading } = useNote(noteId)
  const updateNote = useUpdateNote(noteId)
  const deleteNote = useDeleteNote(noteId)
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setBody(note.body)
      setDirty(false)
    }
  }, [note])

  function handleTitleChange(value: string) {
    setTitle(value)
    setDirty(true)
  }

  function handleBodyChange(value: string) {
    setBody(value)
    setDirty(true)
  }

  async function handleSave() {
    await updateNote.mutateAsync({ title, body })
    setDirty(false)
  }

  async function handleDelete() {
    await deleteNote.mutateAsync()
    void navigate({ to: '/notes' })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    )
  }

  if (!note) {
    return <p className="p-6 text-ink-muted">Note not found.</p>
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-4 flex items-center gap-2">
        <button
          className="text-sm text-ink-muted hover:text-ink"
          onClick={() => void navigate({ to: '/notes' })}
        >
          ← Notes
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <Input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="text-base font-semibold"
          placeholder="Title"
        />
        <Textarea
          value={body}
          onChange={(e) => handleBodyChange(e.target.value)}
          rows={16}
          placeholder="Write something…"
        />

        <p className="text-xs text-ink-muted">
          Last updated: {formatDateTime(note.updated_at)}
        </p>

        <div className="flex items-center justify-between">
          <Button
            variant="danger"
            onClick={() => void handleDelete()}
            disabled={deleteNote.isPending}
          >
            {deleteNote.isPending ? 'Deleting…' : 'Delete'}
          </Button>
          <Button
            onClick={() => void handleSave()}
            disabled={!dirty || updateNote.isPending}
          >
            {updateNote.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  )
}
