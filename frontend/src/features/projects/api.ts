import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/shared/api/client'
import type { ActivityEntry, Goal, Project, Task } from '@/shared/api/types'

// ── Query keys ────────────────────────────────────────────────────────────────

const PROJECTS_KEY = ['projects'] as const
const projectKey = (id: string) => ['projects', id] as const
const timelineKey = (id: string) => ['projects', id, 'timeline'] as const
const tasksKey = (id: string) => ['projects', id, 'tasks'] as const

// ── Queries ───────────────────────────────────────────────────────────────────

export function useProjects() {
  return useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: () => api.get<Project[]>('/projects/'),
  })
}

export function useProject(id: string) {
  return useQuery({
    queryKey: projectKey(id),
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: Boolean(id),
  })
}

export function useProjectTimeline(id: string) {
  return useQuery({
    queryKey: timelineKey(id),
    queryFn: () => api.get<ActivityEntry[]>(`/projects/${id}/timeline`),
    enabled: Boolean(id),
  })
}

export function useProjectTasks(id: string) {
  return useQuery({
    queryKey: tasksKey(id),
    queryFn: () => api.get<Task[]>(`/tasks/?project_id=${id}`),
    enabled: Boolean(id),
  })
}

// ── Mutations ─────────────────────────────────────────────────────────────────

interface CreateProjectBody {
  name: string
  description?: string
  goals?: Goal[]
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateProjectBody) => api.post<Project>('/projects/', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
  })
}

interface UpdateProjectBody {
  name?: string
  description?: string
  goals?: Goal[]
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateProjectBody & { id: string }) =>
      api.patch<Project>(`/projects/${id}`, body),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: PROJECTS_KEY })
      qc.invalidateQueries({ queryKey: projectKey(vars.id) })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
  })
}
