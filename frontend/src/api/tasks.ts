import client from './client'
import type { Task, TaskCreate, TaskUpdate, QueryBuilder } from '@/types'

export const listTasks = () =>
  client.get<Task[]>('/tasks').then(r => r.data)

export const getTask = (id: string) =>
  client.get<Task>(`/tasks/${id}`).then(r => r.data)

export const createTask = (data: TaskCreate) =>
  client.post<Task>('/tasks', data).then(r => r.data)

export const updateTask = (id: string, data: TaskUpdate) =>
  client.put<Task>(`/tasks/${id}`, data).then(r => r.data)

export const deleteTask = (id: string) =>
  client.delete(`/tasks/${id}`).then(r => r.data)

export const previewQuery = (payload: { source: 'pubmed' | 'wos'; query_builder: QueryBuilder | null; raw_query: string | null }) =>
  client.post<{ generated_query: string }>('/tasks/preview-query', payload).then(r => r.data)
