// ─── Settings ────────────────────────────────────────────────────────────────

export interface ProviderSetting {
  provider_name: 'pubmed' | 'wos' | 'easyscholar'
  api_url: string | null
  api_key: string | null
  enabled: boolean
}

export interface EmailSetting {
  sender_email: string
  sender_auth_code: string
  receiver_email: string
  enabled: boolean
  has_sender_auth_code?: boolean
}

// ─── Query Builder ────────────────────────────────────────────────────────────

export type QueryField =
  | 'author'
  | 'topic'
  | 'title'
  | 'journal'
  | 'organization'
  | 'address'
  | 'doi'
  | 'year'
  | 'document_type'
  | 'research_area'
  | 'orcid'
  | 'researcher_id'
  | 'custom'

export type QueryOperator = 'any' | 'all' | 'exact' | 'contains' | 'range' | 'raw'

export interface QueryRule {
  field: QueryField
  operator: QueryOperator
  values?: string[]
  from_value?: number
  to_value?: number
}

export interface QueryBuilder {
  logic: 'AND' | 'OR' | 'NOT'
  rules: QueryRule[]
}

// ─── Schedule ─────────────────────────────────────────────────────────────────

export type Schedule =
  | { type: 'daily'; time: string }
  | { type: 'weekly'; day_of_week: string; time: string }
  | { type: 'monthly'; day: number; time: string }
  | { type: 'cron'; cron: string }

// ─── Task ─────────────────────────────────────────────────────────────────────

export interface Task {
  id: string
  name: string
  description: string
  source: 'pubmed' | 'wos'
  query_builder: QueryBuilder | null
  raw_query: string | null
  enabled: boolean
  auto_sync_enabled: boolean
  schedule: Schedule | null
  notify_on_new_results: boolean
  enrich_with_easyscholar: boolean
  created_at?: string
  updated_at?: string
}

export type TaskCreate = Omit<Task, 'id' | 'created_at' | 'updated_at'>
export type TaskUpdate = Partial<TaskCreate>

// ─── Sync ─────────────────────────────────────────────────────────────────────

export interface SyncJob {
  id: string
  task_id: string
  task_name?: string
  job_type?: string
  status: 'pending' | 'running' | 'success' | 'failed'
  started_at: string | null
  finished_at: string | null
  new_papers?: number
  total_fetched?: number
  total_new?: number
  total_found?: number
  total_saved?: number
  total_updated?: number
  error_message: string | null
}

// ─── Paper ────────────────────────────────────────────────────────────────────

export interface Paper {
  id: string
  title: string
  authors: string[] | string | null
  journal: string | null
  year: number | null
  published_date?: string | null
  doi: string | null
  wos_id?: string | null
  pmid?: string | null
  pmcid?: string | null
  source?: 'pubmed' | 'wos' | string
  abstract: string | null
  citation_count?: number | null
  times_cited?: number | null
  impact_factor?: string | null
  jcr_quartile?: string | null
  cas_quartile?: string | null
  journal_level?: string | null
  quartile: string | null
  task_id: string
}

export interface PaperListParams {
  keyword?: string
  journal?: string
  year?: number
  limit?: number
  offset?: number
}
