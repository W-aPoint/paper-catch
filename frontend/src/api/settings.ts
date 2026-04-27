import client from './client'
import type { ProviderSetting, EmailSetting } from '@/types'

export const saveWosSettings = (data: ProviderSetting) =>
  client.put<ProviderSetting>('/settings/providers/wos', data).then(r => r.data)

export const savePubmedSettings = (data: ProviderSetting) =>
  client.put<ProviderSetting>('/settings/providers/pubmed', data).then(r => r.data)

export const saveEasyscholarSettings = (data: ProviderSetting) =>
  client.put<ProviderSetting>('/settings/providers/easyscholar', data).then(r => r.data)

export const saveEmailSettings = (data: EmailSetting) =>
  client.put<EmailSetting>('/settings/email', data).then(r => r.data)

export const testEmail = (data: EmailSetting) =>
  client.post('/settings/email/test', data).then(r => r.data)

export const testEasyscholar = (params: { journal?: string; issn?: string } = {}) =>
  client.post('/settings/providers/easyscholar/test', null, { params }).then(r => r.data)

export const getWosSettings = () =>
  client.get<ProviderSetting>('/settings/providers/wos').then(r => r.data)

export const getPubmedSettings = () =>
  client.get<ProviderSetting>('/settings/providers/pubmed').then(r => r.data)

export const getEasyscholarSettings = () =>
  client.get<ProviderSetting>('/settings/providers/easyscholar').then(r => r.data)

export const getEmailSettings = () =>
  client.get<EmailSetting>('/settings/email').then(r => r.data)
