import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/shared/api/client'
import type { Task, TaskPriority, TaskStatus } from '@/shared/api/types'

// ─── Query Keys ──────────────────────────────────────────────────────────────

export type TaskFilters = {
  status?: TaskStatus
  projectId?: string
}

function tasksKey(filters?: TaskFilters) {
  return ['tasks', filters ?? {}] as const
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export function useTasks(filters?: TaskFilters) {
  return useQuery({
    queryKey: tasksKey(filters),
    queryFn: () => {
      const params = new URLSearchParams()
      if (filters?.status) params.set('status', filters.status)
      if (filters?.projectId) params.set('project_id', filters.projectId)
      const qs = params.toString()
      return api.get<Task[]>(`/tasks/${qs ? `?${qs}` : ''}`)
    },
  })
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export type CreateTaskPayload = {
  title: string
  description?: string
  priority?: TaskPriority
  deadline?: string
  project_id?: string
}

export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => api.post<Task>('/tasks/', payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export type UpdateTaskPayload = Partial<{
  title: string
  description: string
  priority: TaskPriority
  deadline: string | null
  project_id: string | null
}>

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateTaskPayload & { id: string }) =>
      api.patch<Task>(`/tasks/${id}`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useChangeTaskStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      api.patch<Task>(`/tasks/${id}/status`, { status }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useAddDependency() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, depId }: { id: string; depId: string }) =>
      api.post<Task>(`/tasks/${id}/dependencies/${depId}`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function useRemoveDependency() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, depId }: { id: string; depId: string }) =>
      api.delete(`/tasks/${id}/dependencies/${depId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
