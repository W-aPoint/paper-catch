import client from './client'
import type { Paper, PaperListParams } from '@/types'

export const listPapers = (params: PaperListParams = {}) =>
  client.get<Paper[]>('/papers', { params }).then(r => r.data)

export const exportCsv = () =>
  client.get('/export/csv', { responseType: 'blob' }).then(r => r.data)

export const exportXlsx = () =>
  client.get('/export/xlsx', { responseType: 'blob' }).then(r => r.data)

export const clearPapers = () =>
  client.delete('/papers').then(r => r.data)

export const enrichJournals = () =>
  client.post('/papers/enrich-journals').then(r => r.data)
