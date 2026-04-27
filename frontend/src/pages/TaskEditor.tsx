import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getTask, createTask, updateTask, previewQuery } from '@/api/tasks'
import type { Task, TaskCreate, QueryRule, QueryField, QueryOperator, Schedule } from '@/types'
import { Plus, Trash2, ChevronDown, Eye } from 'lucide-react'

// ─── 字段与运算符标签 ──────────────────────────────────────────────────────────

const FIELDS: QueryField[] = [
  'author', 'topic', 'title', 'journal', 'organization',
  'address', 'doi', 'year', 'document_type', 'research_area',
  'orcid', 'researcher_id', 'custom',
]

const FIELD_LABELS: Record<QueryField, string> = {
  author: '作者',
  topic: '主题',
  title: '标题',
  journal: '期刊',
  organization: '机构',
  address: '地址',
  doi: 'DOI',
  year: '年份',
  document_type: '文献类型',
  research_area: '研究领域',
  orcid: 'ORCID',
  researcher_id: '研究者 ID',
  custom: '自定义',
}

const OPERATORS: QueryOperator[] = ['any', 'all', 'exact', 'contains', 'range', 'raw']

const OPERATOR_LABELS: Record<QueryOperator, string> = {
  any: '任意匹配',
  all: '全部匹配',
  exact: '精确',
  contains: '包含',
  range: '范围',
  raw: '原始',
}

const input = 'border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white'
const btn = 'px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40'

const emptyRule = (): QueryRule => ({ field: 'author', operator: 'any', values: [] })

const emptyTask = (): TaskCreate => ({
  name: '',
  description: '',
  source: 'pubmed',
  query_builder: { logic: 'AND', rules: [emptyRule()] },
  raw_query: null,
  enabled: true,
  auto_sync_enabled: false,
  schedule: null,
  notify_on_new_results: false,
  enrich_with_easyscholar: false,
})

// ─── 条件行 ───────────────────────────────────────────────────────────────────

function QueryRuleRow({ rule, onChange, onRemove }: {
  rule: QueryRule
  onChange: (r: QueryRule) => void
  onRemove: () => void
}) {
  const isRange = rule.operator === 'range'

  return (
    <div className="flex items-start gap-2 mb-2.5">
      <div className="relative">
        <select
          className={`${input} pr-7 appearance-none`}
          value={rule.field}
          onChange={e => onChange({ ...rule, field: e.target.value as QueryField })}
        >
          {FIELDS.map(f => <option key={f} value={f}>{FIELD_LABELS[f]}</option>)}
        </select>
        <ChevronDown size={13} className="absolute right-2 top-3 text-slate-400 pointer-events-none" />
      </div>

      <div className="relative">
        <select
          className={`${input} pr-7 appearance-none`}
          value={rule.operator}
          onChange={e => onChange({ ...rule, operator: e.target.value as QueryOperator })}
        >
          {OPERATORS.map(o => <option key={o} value={o}>{OPERATOR_LABELS[o]}</option>)}
        </select>
        <ChevronDown size={13} className="absolute right-2 top-3 text-slate-400 pointer-events-none" />
      </div>

      {isRange ? (
        <>
          <input
            className={`${input} w-24`}
            type="number"
            placeholder="起始"
            value={rule.from_value ?? ''}
            onChange={e => onChange({ ...rule, from_value: Number(e.target.value) })}
          />
          <span className="text-sm text-slate-400 self-center">–</span>
          <input
            className={`${input} w-24`}
            type="number"
            placeholder="结束"
            value={rule.to_value ?? ''}
            onChange={e => onChange({ ...rule, to_value: Number(e.target.value) })}
          />
        </>
      ) : (
        <input
          className={`${input} flex-1`}
          placeholder="多个值用逗号分隔"
          value={(rule.values ?? []).join(',')}
          onChange={e =>
            onChange({
              ...rule,
              values: e.target.value.split(','),
            })
          }
        />
      )}

      <button
        className="p-2 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors"
        onClick={onRemove}
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

// ─── 定时编辑器 ────────────────────────────────────────────────────────────────

const DAYS = [
  { value: 'mon', label: '周一' },
  { value: 'tue', label: '周二' },
  { value: 'wed', label: '周三' },
  { value: 'thu', label: '周四' },
  { value: 'fri', label: '周五' },
  { value: 'sat', label: '周六' },
  { value: 'sun', label: '周日' },
]

function ScheduleEditor({ value, onChange }: {
  value: Schedule | null
  onChange: (s: Schedule | null) => void
}) {
  const type = value?.type ?? 'none'

  const setType = (t: string) => {
    if (t === 'none')    { onChange(null); return }
    if (t === 'daily')   onChange({ type: 'daily', time: '09:00' })
    if (t === 'weekly')  onChange({ type: 'weekly', day_of_week: 'mon', time: '09:00' })
    if (t === 'monthly') onChange({ type: 'monthly', day: 1, time: '09:00' })
    if (t === 'cron')    onChange({ type: 'cron', cron: '0 9 * * 1' })
  }

  return (
    <div className="space-y-3">
      <div className="relative inline-block">
        <select
          className={`${input} pr-7 appearance-none`}
          value={type}
          onChange={e => setType(e.target.value)}
        >
          <option value="none">不设置</option>
          <option value="daily">每天</option>
          <option value="weekly">每周</option>
          <option value="monthly">每月</option>
          <option value="cron">Cron 表达式</option>
        </select>
        <ChevronDown size={13} className="absolute right-2 top-3 text-slate-400 pointer-events-none" />
      </div>

      {value?.type === 'daily' && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">执行时间</span>
          <input
            className={`${input} w-32`}
            type="time"
            value={value.time}
            onChange={e => onChange({ ...value, time: e.target.value })}
          />
        </div>
      )}

      {value?.type === 'weekly' && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-slate-500">星期</span>
          <div className="relative">
            <select
              className={`${input} pr-7 appearance-none`}
              value={value.day_of_week}
              onChange={e => onChange({ ...value, day_of_week: e.target.value })}
            >
              {DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2 top-3 text-slate-400 pointer-events-none" />
          </div>
          <span className="text-sm text-slate-500">时间</span>
          <input
            className={`${input} w-32`}
            type="time"
            value={value.time}
            onChange={e => onChange({ ...value, time: e.target.value })}
          />
        </div>
      )}

      {value?.type === 'monthly' && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">每月第</span>
          <input
            className={`${input} w-20`}
            type="number"
            min={1}
            max={31}
            value={value.day}
            onChange={e => onChange({ ...value, day: Number(e.target.value) })}
          />
          <span className="text-sm text-slate-500">天，时间</span>
          <input
            className={`${input} w-32`}
            type="time"
            value={value.time}
            onChange={e => onChange({ ...value, time: e.target.value })}
          />
        </div>
      )}

      {value?.type === 'cron' && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500">Cron</span>
          <input
            className={`${input} w-48 font-mono`}
            placeholder="0 9 * * 1"
            value={value.cron}
            onChange={e => onChange({ ...value, cron: e.target.value })}
          />
        </div>
      )}
    </div>
  )
}

// ─── 主体 ──────────────────────────────────────────────────────────────────────

const OPTION_LABELS: Partial<Record<keyof TaskCreate, string>> = {
  enabled: '启用任务',
  auto_sync_enabled: '自动同步',
  notify_on_new_results: '发现新论文时邮件通知',
  enrich_with_easyscholar: '使用 EasyScholar 补充期刊分区',
}

export default function TaskEditor() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: existing } = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => getTask(id!),
    enabled: !isNew,
  })

  const [form, setForm] = useState<TaskCreate>(emptyTask())
  const [mode, setMode] = useState<'builder' | 'raw'>('builder')
  const [preview, setPreview] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  useEffect(() => {
    if (existing) {
      const { id: _id, created_at: _c, updated_at: _u, ...rest } = existing as Task & { id: string; created_at?: string; updated_at?: string }
      setForm(rest)
      setMode(existing.raw_query ? 'raw' : 'builder')
    }
  }, [existing])

  const saveMut = useMutation({
    mutationFn: () => isNew ? createTask(form) : updateTask(id!, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      navigate('/tasks')
    },
  })

  const previewMut = useMutation({
    mutationFn: previewQuery,
    onSuccess: data => { setPreview(data.generated_query); setPreviewError(null) },
    onError: (e: unknown) => setPreviewError(e instanceof Error ? e.message : '预览失败'),
  })

  const rules = form.query_builder?.rules ?? []

  const updateRule = (i: number, rule: QueryRule) => {
    const updated = [...(form.query_builder?.rules ?? [])]
    updated[i] = rule
    setForm(f => ({ ...f, query_builder: { ...f.query_builder!, rules: updated } }))
  }

  const removeRule = (i: number) => {
    const updated = (form.query_builder?.rules ?? []).filter((_, idx) => idx !== i)
    setForm(f => ({ ...f, query_builder: { ...f.query_builder!, rules: updated } }))
  }

  const addRule = () => {
    setForm(f => ({
      ...f,
      query_builder: {
        logic: f.query_builder?.logic ?? 'AND',
        rules: [...(f.query_builder?.rules ?? []), emptyRule()],
      },
    }))
  }

  const handlePreview = () => {
    if (mode === 'builder') {
      previewMut.mutate({ source: form.source, query_builder: form.query_builder, raw_query: null })
    } else {
      previewMut.mutate({ source: form.source, query_builder: null, raw_query: form.raw_query })
    }
  }

  const sectionClass = 'bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm'
  const sectionTitle = 'text-xs font-bold text-slate-500 uppercase tracking-widest mb-4'

  return (
    <div className="p-8 max-w-3xl space-y-5">
      <div className="mb-2">
        <h1 className="text-2xl font-bold text-slate-900">{isNew ? '新建任务' : '编辑任务'}</h1>
        <p className="text-sm text-slate-400 mt-1">{isNew ? '配置一个新的 WoS 论文检索任务' : '修改检索任务配置'}</p>
      </div>

      {/* 基本信息 */}
      <div className={sectionClass}>
        <h2 className={sectionTitle}>基本信息</h2>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            任务名称 <span className="text-orange-500">*</span>
          </label>
          <input
            className={`${input} w-full`}
            placeholder="为这个检索任务起个名字"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">描述（可选）</label>
          <input
            className={`${input} w-full`}
            placeholder="简单描述检索目的"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">检索来源</label>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-sm font-semibold w-fit">
            {(['pubmed', 'wos'] as const).map(source => (
              <button
                key={source}
                type="button"
                className={`px-4 py-2 transition-colors ${form.source === source ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                onClick={() => setForm(f => ({ ...f, source }))}
              >
                {source === 'pubmed' ? 'PubMed' : 'Web of Science'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 检索条件 */}
      <div className={sectionClass}>
        <div className="flex items-center justify-between">
          <h2 className={sectionTitle} style={{ marginBottom: 0 }}>检索条件</h2>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-semibold">
            <button
              className={`px-3.5 py-1.5 transition-colors ${mode === 'builder' ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
              onClick={() => setMode('builder')}
            >
              构建器
            </button>
            <button
              className={`px-3.5 py-1.5 transition-colors ${mode === 'raw' ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
              onClick={() => setMode('raw')}
            >
              原始查询
            </button>
          </div>
        </div>

        {mode === 'builder' ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm text-slate-500">条件逻辑</span>
              <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-semibold">
                {(['AND', 'OR'] as const).map(l => (
                  <button
                    key={l}
                    className={`px-3.5 py-1.5 transition-colors ${form.query_builder?.logic === l ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                    onClick={() => setForm(f => ({ ...f, query_builder: { ...f.query_builder!, logic: l } }))}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {rules.map((rule, i) => (
              <QueryRuleRow
                key={i}
                rule={rule}
                onChange={r => updateRule(i, r)}
                onRemove={() => removeRule(i)}
              />
            ))}

            <button
              className="flex items-center gap-1.5 text-sm text-orange-500 hover:text-orange-600 font-medium"
              onClick={addRule}
            >
              <Plus size={14} />
              添加条件
            </button>
          </>
        ) : (
          <textarea
            className={`${input} w-full h-28 resize-none font-mono text-xs`}
            placeholder={form.source === 'pubmed'
              ? `"Zhang San"[Author] AND "machine learning"[Title/Abstract]`
              : `AU=("Zhang San") AND TS=("machine learning")`}
            value={form.raw_query ?? ''}
            onChange={e => setForm(f => ({ ...f, raw_query: e.target.value || null }))}
          />
        )}

        <div className="flex items-center gap-3">
          <button
            className={`${btn} flex items-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200`}
            onClick={handlePreview}
            disabled={previewMut.isPending}
          >
            <Eye size={14} />
            {previewMut.isPending ? '生成中…' : '预览查询语句'}
          </button>
        </div>

        {preview && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs font-mono text-slate-700 break-all leading-relaxed">
            {preview}
          </div>
        )}
        {previewError && (
          <div className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">{previewError}</div>
        )}
      </div>

      {/* 选项 */}
      <div className={sectionClass}>
        <h2 className={sectionTitle}>任务选项</h2>
        <div className="space-y-3">
          {(Object.entries(OPTION_LABELS) as [keyof TaskCreate, string][]).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={!!form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.checked }))}
                className="rounded accent-orange-500 w-4 h-4"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* 定时设置 */}
      {form.auto_sync_enabled && (
        <div className={sectionClass}>
          <h2 className={sectionTitle}>定时设置</h2>
          <ScheduleEditor
            value={form.schedule}
            onChange={s => setForm(f => ({ ...f, schedule: s }))}
          />
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex items-center gap-3 pb-8">
        <button
          className={`${btn} bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-200`}
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending || !form.name}
        >
          {saveMut.isPending ? '保存中…' : isNew ? '创建任务' : '保存修改'}
        </button>
        <button
          className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}
          onClick={() => navigate('/tasks')}
        >
          取消
        </button>
        {saveMut.isError && (
          <span className="text-sm text-red-500">
            {saveMut.error instanceof Error ? saveMut.error.message : '保存失败，请重试'}
          </span>
        )}
      </div>
    </div>
  )
}
