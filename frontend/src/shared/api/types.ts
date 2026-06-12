export interface Workspace {
  id: string
  name: string
  storage_path: string
  appearance: string
  created_at: string
  updated_at: string
}

export interface Note {
  id: string
  title: string
  body: string
  created_at: string
  updated_at: string
}

export type TaskStatus = 'inbox' | 'planned' | 'doing' | 'review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  deadline: string | null
  project_id: string | null
  is_blocked: boolean
  depends_on_ids: string[]
  created_at: string
  updated_at: string
}

export interface Goal {
  title: string
  done: boolean
}

export interface Project {
  id: string
  name: string
  description: string
  goals: Goal[]
  created_at: string
  updated_at: string
}

export interface FileItem {
  id: string
  original_name: string
  mime_type: string
  size_bytes: number
  relative_path: string
  extracted_text: string | null
  created_at: string
  updated_at: string
}

export type JobStatus = 'pending' | 'running' | 'done' | 'failed'

export interface Job {
  id: string
  kind: string
  status: JobStatus
  payload: Record<string, unknown>
  error: string | null
  started_at: string | null
  finished_at: string | null
  created_at: string
}

export interface ActivityEntry {
  id: string
  entity_kind: string
  entity_id: string
  action: string
  detail: Record<string, unknown>
  created_at: string
}

export interface SearchResults {
  notes: Note[]
  files: FileItem[]
  tasks: Task[]
  projects: Project[]
}

export interface DashboardCounts {
  notes: number
  files: number
  tasks_open: number
  tasks_done: number
  projects: number
}

export interface DashboardData {
  overdue_tasks: Task[]
  due_today: Task[]
  recent_activity: ActivityEntry[]
  counts: DashboardCounts
}
