import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'

import { useNotes, useCreateNote } from '@/features/notes/api'
import { Button } from '@/shared/ui/button'
import { Card, CardTitle } from '@/shared/ui/card'
import { Input, Textarea } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'
import { Spinner } from '@/shared/ui/spinner'
import { formatDateTime } from '@/shared/lib/utils'

export function NoteListPage() {
  const { data: notes, isLoading } = useNotes()
  const createNote = useCreateNote()
  const navigate = useNavigate()

  const [modalOpen, setModalOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')

  function openModal() {
    setNewTitle('')
    setNewBody('')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
  }

  async function handleCreate() {
    if (!newTitle.trim()) return
    const note = await createNote.mutateAsync({ title: newTitle.trim(), body: newBody })
    setModalOpen(false)
    void navigate({ to: '/notes/$noteId', params: { noteId: note.id } })
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Notes</h1>
        <Button onClick={openModal}>New note</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : notes && notes.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <Card
              key={note.id}
              className="cursor-pointer transition-colors hover:bg-surface-muted"
              onClick={() =>
                void navigate({ to: '/notes/$noteId', params: { noteId: note.id } })
              }
            >
              <CardTitle>{note.title}</CardTitle>
              <p className="mb-3 line-clamp-3 text-sm text-ink-muted">{note.body}</p>
              <p className="text-xs text-ink-muted">{formatDateTime(note.updated_at)}</p>
            </Card>
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-ink-muted">
          No notes yet.{' '}
          <button className="text-accent underline" onClick={openModal}>
            Create your first note.
          </button>
        </p>
      )}

      <Modal open={modalOpen} onClose={closeModal} title="New note">
        <div className="flex flex-col gap-3">
          <Input
            placeholder="Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            autoFocus
          />
          <Textarea
            placeholder="Write something…"
            rows={6}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleCreate()}
              disabled={!newTitle.trim() || createNote.isPending}
            >
              {createNote.isPending ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
