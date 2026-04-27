import client from './client'
import type { SyncJob } from '@/types'

export const syncTask = (taskId: string, limit = 50) =>
  client.post(`/sync/tasks/${taskId}?limit=${limit}`).then(r => r.data)

export const syncTaskBackground = (taskId: string, limit = 50) =>
  client.post(`/sync/tasks/${taskId}/background?limit=${limit}`).then(r => r.data)

export const listSyncJobs = () =>
  client.get<SyncJob[]>('/sync/jobs').then(r => r.data)

export const getSyncJob = (jobId: string) =>
  client.get<SyncJob>(`/sync/jobs/${jobId}`).then(r => r.data)

export const clearSyncJobs = () =>
  client.delete('/sync/jobs').then(r => r.data)
