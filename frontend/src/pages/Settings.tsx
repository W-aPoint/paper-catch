import { useState, type ComponentType, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getEmailSettings,
  getEasyscholarSettings,
  getPubmedSettings,
  getWosSettings,
  saveEasyscholarSettings,
  saveEmailSettings,
  savePubmedSettings,
  saveWosSettings,
  testEasyscholar,
  testEmail,
} from '@/api/settings'
import type { EmailSetting, ProviderSetting } from '@/types'
import { AlertCircle, BookMarked, BookOpen, CheckCircle, Globe, Mail } from 'lucide-react'

const input =
  'w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white placeholder:text-slate-300'
const btn = 'px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40'

function Section({
  title,
  icon: Icon,
  accent,
  children,
}: {
  title: string
  icon: ComponentType<{ size?: number; className?: string }>
  accent: string
  children: ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <div className={`px-6 py-4 border-b border-slate-100 flex items-center gap-3 ${accent}`}>
        <div className="w-8 h-8 bg-white/60 rounded-lg flex items-center justify-center">
          <Icon size={16} className="text-current opacity-80" />
        </div>
        <h2 className="text-sm font-bold tracking-wide">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-semibold text-slate-700 mb-1">{label}</label>
      {hint && <p className="text-xs text-slate-400 mb-1.5">{hint}</p>}
      {children}
    </div>
  )
}

function Result({ ok, msg }: { ok: boolean; msg: string }) {
  return (
    <span className={`flex items-center gap-1 text-sm ${ok ? 'text-emerald-600' : 'text-red-500'}`}>
      {ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
      {msg}
    </span>
  )
}

export default function Settings() {
  const qc = useQueryClient()
  const [wosLocal, setWosLocal] = useState<ProviderSetting | null>(null)
  const [pubmedLocal, setPubmedLocal] = useState<ProviderSetting | null>(null)
  const [esLocal, setEsLocal] = useState<ProviderSetting | null>(null)
  const [emailLocal, setEmailLocal] = useState<EmailSetting | null>(null)
  const [emailResult, setEmailResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [esResult, setEsResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [esTestJournal, setEsTestJournal] = useState('Nature')

  const { data: pubmedData } = useQuery({ queryKey: ['settings', 'pubmed'], queryFn: getPubmedSettings })
  const { data: wosData } = useQuery({ queryKey: ['settings', 'wos'], queryFn: getWosSettings })
  const { data: esData } = useQuery({ queryKey: ['settings', 'easyscholar'], queryFn: getEasyscholarSettings })
  const { data: emailData } = useQuery({ queryKey: ['settings', 'email'], queryFn: getEmailSettings })

  const pubmedVal = pubmedLocal ?? pubmedData ?? { provider_name: 'pubmed', api_url: '', api_key: '', enabled: true }
  const wosVal = wosLocal ?? wosData ?? { provider_name: 'wos', api_url: '', api_key: '', enabled: true }
  const esVal = esLocal ?? esData ?? { provider_name: 'easyscholar', api_url: null, api_key: '', enabled: true }
  const emailVal = emailLocal ?? {
    sender_email: emailData?.sender_email ?? '',
    sender_auth_code: '',
    receiver_email: emailData?.receiver_email ?? '',
    enabled: emailData?.enabled ?? true,
    has_sender_auth_code: emailData?.has_sender_auth_code ?? false,
  }

  const pubmedMut = useMutation({
    mutationFn: savePubmedSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'pubmed'] }),
  })
  const wosMut = useMutation({
    mutationFn: saveWosSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'wos'] }),
  })
  const esMut = useMutation({
    mutationFn: saveEasyscholarSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'easyscholar'] }),
  })
  const emailMut = useMutation({
    mutationFn: saveEmailSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'email'] }),
  })
  const emailTestMut = useMutation({ mutationFn: testEmail })
  const esTestMut = useMutation({ mutationFn: testEasyscholar })

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">系统设置</h1>
        <p className="text-sm text-slate-400 mt-1">配置检索来源、期刊增强和邮件通知</p>
      </div>

      <Section title="PubMed" icon={BookOpen} accent="bg-emerald-50 text-emerald-700">
        <Field label="E-utilities 地址" hint="可留空，默认使用 NCBI PubMed 官方接口">
          <input
            className={input}
            placeholder="https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
            value={pubmedVal.api_url ?? ''}
            onChange={e => setPubmedLocal({ ...pubmedVal, api_url: e.target.value || null })}
          />
        </Field>
        <Field label="NCBI API Key（可选）" hint="不填写也可以检索；填写后请求额度通常更宽松">
          <input
            className={input}
            type="password"
            placeholder="可选"
            value={pubmedVal.api_key ?? ''}
            onChange={e => setPubmedLocal({ ...pubmedVal, api_key: e.target.value })}
          />
        </Field>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input type="checkbox" checked={pubmedVal.enabled} onChange={e => setPubmedLocal({ ...pubmedVal, enabled: e.target.checked })} className="rounded accent-orange-500" />
            启用
          </label>
          <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} disabled={pubmedMut.isPending} onClick={() => pubmedMut.mutate(pubmedVal)}>
            {pubmedMut.isPending ? '保存中...' : '保存'}
          </button>
          {pubmedMut.isSuccess && <Result ok msg="已保存" />}
        </div>
      </Section>

      <Section title="Web of Science" icon={Globe} accent="bg-blue-50 text-blue-700">
        <Field label="API 地址">
          <input className={input} placeholder="https://api.clarivate.com/apis/wos-starter/v1" value={wosVal.api_url ?? ''} onChange={e => setWosLocal({ ...wosVal, api_url: e.target.value })} />
        </Field>
        <Field label="API 密钥">
          <input className={input} type="password" placeholder="输入 WoS API Key" value={wosVal.api_key ?? ''} onChange={e => setWosLocal({ ...wosVal, api_key: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input type="checkbox" checked={wosVal.enabled} onChange={e => setWosLocal({ ...wosVal, enabled: e.target.checked })} className="rounded accent-orange-500" />
            启用
          </label>
          <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} disabled={wosMut.isPending} onClick={() => wosMut.mutate(wosVal)}>
            {wosMut.isPending ? '保存中...' : '保存'}
          </button>
          {wosMut.isSuccess && <Result ok msg="已保存" />}
        </div>
      </Section>

      <Section title="EasyScholar 期刊信息" icon={BookMarked} accent="bg-violet-50 text-violet-700">
        <Field label="API 密钥" hint="用于自动补充期刊分区、IF 等信息">
          <input className={input} type="password" placeholder="输入 EasyScholar API Key" value={esVal.api_key ?? ''} onChange={e => setEsLocal({ ...esVal, api_key: e.target.value })} />
        </Field>
        <Field label="测试期刊名" hint="点击测试时会用这个期刊名查询 EasyScholar">
          <input className={input} placeholder="Nature" value={esTestJournal} onChange={e => setEsTestJournal(e.target.value)} />
        </Field>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input type="checkbox" checked={esVal.enabled} onChange={e => setEsLocal({ ...esVal, enabled: e.target.checked })} className="rounded accent-orange-500" />
            启用
          </label>
          <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} disabled={esMut.isPending} onClick={() => esMut.mutate(esVal)}>
            {esMut.isPending ? '保存中...' : '保存'}
          </button>
          <button
            className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}
            disabled={esTestMut.isPending}
            onClick={() =>
              esTestMut.mutate(
                { journal: esTestJournal || 'Nature' },
                {
                  onSuccess: () => setEsResult({ ok: true, msg: 'EasyScholar 测试成功' }),
                  onError: (e: unknown) => setEsResult({ ok: false, msg: e instanceof Error ? e.message : 'EasyScholar 测试失败' }),
                },
              )
            }
          >
            {esTestMut.isPending ? '测试中...' : '测试 EasyScholar'}
          </button>
          {esMut.isSuccess && <Result ok msg="已保存" />}
          {esResult && <Result {...esResult} />}
        </div>
      </Section>

      <Section title="邮件通知" icon={Mail} accent="bg-orange-50 text-orange-700">
        <Field label="发件邮箱">
          <input className={input} placeholder="your@email.com" value={emailVal.sender_email} onChange={e => setEmailLocal({ ...emailVal, sender_email: e.target.value })} />
        </Field>
        <Field label="发件授权码" hint={emailVal.has_sender_auth_code ? '已保存授权码；不修改时可以留空' : '不是登录密码，需要在邮箱设置中开启 SMTP 并生成授权码'}>
          <input
            className={input}
            type="password"
            placeholder={emailVal.has_sender_auth_code ? '已保存，留空则不修改' : '邮箱 SMTP 授权码'}
            value={emailVal.sender_auth_code}
            onChange={e => setEmailLocal({ ...emailVal, sender_auth_code: e.target.value })}
          />
        </Field>
        <Field label="收件邮箱">
          <input className={input} placeholder="receiver@email.com" value={emailVal.receiver_email} onChange={e => setEmailLocal({ ...emailVal, receiver_email: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input type="checkbox" checked={emailVal.enabled} onChange={e => setEmailLocal({ ...emailVal, enabled: e.target.checked })} className="rounded accent-orange-500" />
            启用
          </label>
          <button className={`${btn} bg-orange-500 text-white hover:bg-orange-600`} disabled={emailMut.isPending} onClick={() => emailMut.mutate(emailVal)}>
            {emailMut.isPending ? '保存中...' : '保存'}
          </button>
          <button
            className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}
            disabled={emailTestMut.isPending}
            onClick={() =>
              emailTestMut.mutate(emailVal, {
                onSuccess: () => setEmailResult({ ok: true, msg: '测试邮件已发送' }),
                onError: (e: unknown) => setEmailResult({ ok: false, msg: e instanceof Error ? e.message : '发送失败' }),
              })
            }
          >
            {emailTestMut.isPending ? '发送中...' : '发送测试邮件'}
          </button>
          {emailMut.isSuccess && <Result ok msg="已保存" />}
          {emailResult && <Result {...emailResult} />}
        </div>
      </Section>
    </div>
  )
}
