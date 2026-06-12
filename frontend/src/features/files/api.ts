import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/shared/api/client'
import type { FileItem, Job } from '@/shared/api/types'

export function useFiles() {
  return useQuery<FileItem[]>({
    queryKey: ['files'],
    queryFn: () => api.get<FileItem[]>('/files/'),
  })
}

export function useUploadFile() {
  const qc = useQueryClient()
  return useMutation<FileItem, Error, File>({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return api.upload<FileItem>('/files/', form)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['files'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
      void qc.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}

export function useDeleteFile() {
  const qc = useQueryClient()
  return useMutation<void, Error, string>({
    mutationFn: (id: string) => api.delete(`/files/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['files'] })
      void qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useJobs() {
  return useQuery<Job[]>({
    queryKey: ['jobs'],
    queryFn: () => api.get<Job[]>('/jobs/'),
    refetchInterval: 5000,
  })
}
