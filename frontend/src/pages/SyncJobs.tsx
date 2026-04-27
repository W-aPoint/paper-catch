import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { clearSyncJobs, listSyncJobs } from '@/api/sync'
import type { SyncJob } from '@/types'
import { Activity, ChevronDown, ChevronRight, RefreshCw, Trash2 } from 'lucide-react'
import { clsx } from 'clsx'

const statusConfig: Record<SyncJob['status'], { label: string; style: string; dot: string }> = {
  pending: { label: '等待中', style: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  running: { label: '同步中', style: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500 animate-pulse' },
  success: { label: '已完成', style: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  failed: { label: '失败', style: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
}

function parseBackendTime(iso: string | null) {
  if (!iso) return null
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(iso)) return new Date(iso)
  return new Date(`${iso}Z`)
}

function fmt(iso: string | null) {
  const date = parseBackendTime(iso)
  if (!date) return '-'
  return date.toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function totalNew(job: SyncJob) {
  return job.total_new ?? job.new_papers ?? 0
}

function totalFound(job: SyncJob) {
  return job.total_found ?? job.total_fetched ?? 0
}

export default function SyncJobs() {
  const qc = useQueryClient()
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const { data: jobs = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['sync-jobs'],
    queryFn: listSyncJobs,
  })
  const clearMut = useMutation({
    mutationFn: clearSyncJobs,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sync-jobs'] }),
  })

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; title: string; jobs: SyncJob[] }>()
    for (const job of jobs) {
      const key = String(job.task_id ?? 'manual')
      const title = job.task_name || (job.task_id ? `任务 ${job.task_id}` : '未关联任务')
      if (!map.has(key)) map.set(key, { key, title, jobs: [] })
      map.get(key)!.jobs.push(job)
    }
    return Array.from(map.values()).sort((a, b) => {
      const aTime = a.jobs[0]?.started_at ?? ''
      const bTime = b.jobs[0]?.started_at ?? ''
      return bTime.localeCompare(aTime)
    })
  }, [jobs])

  const clear = () => {
    if (confirm('确认清空所有同步记录？论文数据不会被删除。')) {
      clearMut.mutate()
    }
  }

  const toggle = (key: string) => {
    setOpenGroups(value => ({ ...value, [key]: !(value[key] ?? true) }))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">同步记录</h1>
          <p className="text-sm text-slate-400 mt-1">按检索任务分组查看同步情况，支持展开和收回</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-40" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            刷新
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-red-200 rounded-xl hover:bg-red-50 text-red-600 transition-colors disabled:opacity-40" onClick={clear} disabled={clearMut.isPending || jobs.length === 0}>
            <Trash2 size={14} />
            清空记录
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-sm text-slate-400">加载中...</div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mb-5 ring-1 ring-slate-100">
            <Activity size={32} className="text-slate-300" />
          </div>
          <h3 className="text-base font-semibold text-slate-600 mb-2">暂无同步记录</h3>
          <p className="text-sm text-slate-400">在检索任务页点击播放按钮触发同步后，记录会显示在这里。</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(group => {
            const isOpen = openGroups[group.key] ?? true
            const latest = group.jobs[0]
            const newCount = group.jobs.reduce((sum, job) => sum + totalNew(job), 0)
            const foundCount = group.jobs.reduce((sum, job) => sum + totalFound(job), 0)
            const failedCount = group.jobs.filter(job => job.status === 'failed').length

            return (
              <div key={group.key} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <button className="w-full px-5 py-4 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left" onClick={() => toggle(group.key)}>
                  {isOpen ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-slate-400" />}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{group.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">最近同步 {fmt(latest?.started_at ?? null)} · {group.jobs.length} 条记录</div>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-xs">
                    <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">新增 {newCount}</span>
                    <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">找到 {foundCount}</span>
                    {failedCount > 0 && <span className="px-2 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">失败 {failedCount}</span>}
                  </div>
                </button>

                {isOpen && (
                  <table className="w-full text-sm border-t border-slate-100">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">状态</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">来源</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">开始时间</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">结束时间</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">新增</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">找到</th>
                        <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">错误</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.jobs.map(job => {
                        const cfg = statusConfig[job.status] ?? statusConfig.pending
                        return (
                          <tr key={job.id} className="border-b border-slate-100 last:border-0 hover:bg-orange-50/20 transition-colors">
                            <td className="px-4 py-3.5">
                              <span className={clsx('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border', cfg.style)}>
                                <span className={clsx('w-1.5 h-1.5 rounded-full', cfg.dot)} />
                                {cfg.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">{job.job_type ?? '-'}</td>
                            <td className="px-4 py-3.5 text-slate-400 whitespace-nowrap text-xs">{fmt(job.started_at)}</td>
                            <td className="px-4 py-3.5 text-slate-400 whitespace-nowrap text-xs">{fmt(job.finished_at)}</td>
                            <td className="px-4 py-3.5">{totalNew(job) > 0 ? <span className="font-semibold text-emerald-600">+{totalNew(job)}</span> : <span className="text-slate-400">{totalNew(job)}</span>}</td>
                            <td className="px-4 py-3.5 text-slate-500">{totalFound(job)}</td>
                            <td className="px-4 py-3.5 text-red-500 text-xs max-w-xs truncate">{job.error_message ?? <span className="text-slate-300">-</span>}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
