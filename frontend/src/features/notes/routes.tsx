import { createRoute } from '@tanstack/react-router'

import { rootRoute } from '@/app/root-route'
import { NoteListPage } from '@/features/notes/components/note-list'
import { NoteDetailPage } from '@/features/notes/components/note-detail'

const notesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/notes',
  component: NoteListPage,
})

const noteDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/notes/$noteId',
  component: function NoteDetailRoute() {
    const { noteId } = noteDetailRoute.useParams()
    return <NoteDetailPage noteId={noteId} />
  },
})

export const notesRoutes = [notesRoute, noteDetailRoute]
