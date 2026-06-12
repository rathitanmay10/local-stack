import { Download, FileAudio, FileImage, FileText, FileX, Trash2, Upload } from 'lucide-react'
import { useRef } from 'react'

import { getActiveWorkspaceId } from '@/shared/api/client'
import type { FileItem, Job } from '@/shared/api/types'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { formatDateTime } from '@/shared/lib/utils'

import { useDeleteFile, useFiles, useJobs, useUploadFile } from '../api'
import { JobIndicator } from './job-indicator'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getMimeIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return <FileImage className="h-4 w-4 text-ink-muted" />
  if (mimeType.startsWith('audio/')) return <FileAudio className="h-4 w-4 text-ink-muted" />
  if (mimeType.startsWith('text/')) return <FileText className="h-4 w-4 text-ink-muted" />
  return <FileX className="h-4 w-4 text-ink-muted" />
}

function findExtractJob(jobs: Job[], fileId: string): Job | undefined {
  return jobs.find(
    (j) => j.kind === 'extract_text' && j.payload['file_id'] === fileId,
  )
}

async function downloadFile(file: FileItem): Promise<void> {
  const headers: HeadersInit = {}
  const wsId = getActiveWorkspaceId()
  if (wsId) headers['X-Workspace-Id'] = wsId

  const res = await fetch(`/api/files/${file.id}/download`, { headers })
  if (!res.ok) return

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.original_name
  a.click()
  URL.revokeObjectURL(url)
}

interface FileRowProps {
  file: FileItem
  job: Job | undefined
  onDelete: (id: string) => void
  isDeleting: boolean
}

function FileRow({ file, job, onDelete, isDeleting }: FileRowProps) {
  return (
    <tr className="border-b border-line last:border-0 hover:bg-surface-muted">
      <td className="py-3 pl-4 pr-2">
        {getMimeIcon(file.mime_type)}
      </td>
      <td className="py-3 pr-4">
        <span className="text-sm text-ink">{file.original_name}</span>
      </td>
      <td className="py-3 pr-4 text-sm text-ink-muted whitespace-nowrap">
        {formatBytes(file.size_bytes)}
      </td>
      <td className="py-3 pr-4 text-sm text-ink-muted whitespace-nowrap">
        {formatDateTime(file.created_at)}
      </td>
      <td className="py-3 pr-4">
        <JobIndicator job={job} />
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Download ${file.original_name}`}
            onClick={() => void downloadFile(file)}
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${file.original_name}`}
            disabled={isDeleting}
            onClick={() => onDelete(file.id)}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </td>
    </tr>
  )
}

export function FileListPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { data: files, isLoading: filesLoading } = useFiles()
  const { data: jobs = [] } = useJobs()
  const uploadMutation = useUploadFile()
  const deleteMutation = useDeleteFile()

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    uploadMutation.mutate(file)
    e.target.value = ''
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (!file) return
    uploadMutation.mutate(file)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Files</h1>
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMutation.isPending}
        >
          <Upload className="h-4 w-4" />
          {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="mb-4 rounded-lg border-2 border-dashed border-line p-6 text-center text-sm text-ink-muted transition-colors hover:border-accent"
      >
        Drop a file here to upload
      </div>

      {filesLoading ? (
        <Spinner />
      ) : !files || files.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-muted">No files yet. Upload one above.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line bg-surface-muted text-xs font-medium uppercase tracking-wide text-ink-muted">
                <th className="py-2 pl-4 pr-2 w-8"></th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4 whitespace-nowrap">Size</th>
                <th className="py-2 pr-4 whitespace-nowrap">Uploaded</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => (
                <FileRow
                  key={file.id}
                  file={file}
                  job={findExtractJob(jobs, file.id)}
                  onDelete={(id) => deleteMutation.mutate(id)}
                  isDeleting={deleteMutation.isPending}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
