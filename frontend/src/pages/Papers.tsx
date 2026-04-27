import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { clearPapers, enrichJournals, exportCsv, exportXlsx, listPapers } from '@/api/papers'
import type { PaperListParams } from '@/types'
import { Download, FileText, Search, Trash2, X } from 'lucide-react'

const input = 'border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white placeholder:text-slate-300'

const QUARTILE_COLORS: Record<string, string> = {
  Q1: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Q2: 'bg-blue-50 text-blue-700 border-blue-200',
  Q3: 'bg-orange-50 text-orange-700 border-orange-200',
  Q4: 'bg-slate-100 text-slate-600 border-slate-200',
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function formatAuthors(authors: string[] | string | null | undefined) {
  if (Array.isArray(authors)) return authors.join('; ')
  return authors ?? ''
}

function shortAuthors(authors: string[] | string | null | undefined) {
  if (!Array.isArray(authors)) return authors ?? ''
  if (authors.length <= 3) return authors.join('; ')
  return `${authors.slice(0, 3).join('; ')} 等 ${authors.length} 位作者`
}

function sciZone(paper: { cas_quartile?: string | null }) {
  return paper.cas_quartile ?? null
}

function displayDate(paper: { published_date?: string | null; year?: number | null }) {
  return paper.published_date ?? paper.year ?? '-'
}

export default function Papers() {
  const qc = useQueryClient()
  const [params, setParams] = useState<PaperListParams>({ limit: 100, offset: 0 })
  const [draft, setDraft] = useState({ keyword: '', journal: '', year: '' })

  const { data: papers = [], isLoading } = useQuery({
    queryKey: ['papers', params],
    queryFn: () => listPapers(params),
  })

  const clearMut = useMutation({
    mutationFn: clearPapers,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['papers'] }),
  })
  const enrichMut = useMutation({
    mutationFn: enrichJournals,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['papers'] }),
  })

  const search = () => {
    setParams({
      keyword: draft.keyword || undefined,
      journal: draft.journal || undefined,
      year: draft.year ? Number(draft.year) : undefined,
      limit: 100,
      offset: 0,
    })
  }

  const clearFilters = () => {
    setDraft({ keyword: '', journal: '', year: '' })
    setParams({ limit: 100, offset: 0 })
  }

  const clearAllPapers = () => {
    if (confirm('确认清空论文列表？同步记录和任务不会删除。')) {
      clearMut.mutate()
    }
  }

  const handleExport = async (type: 'csv' | 'xlsx') => {
    const blob = type === 'csv' ? await exportCsv() : await exportXlsx()
    downloadBlob(blob, `papers.${type}`)
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">论文列表</h1>
          <p className="text-sm text-slate-400 mt-1">查看、筛选、清空和导出已同步论文</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors" onClick={() => handleExport('csv')}>
            <Download size={14} />
            导出 CSV
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors" onClick={() => handleExport('xlsx')}>
            <Download size={14} />
            导出 XLSX
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-40" disabled={enrichMut.isPending || papers.length === 0} onClick={() => enrichMut.mutate()}>
            {enrichMut.isPending ? '更新中...' : '更新期刊信息'}
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-red-200 rounded-xl hover:bg-red-50 text-red-600 transition-colors disabled:opacity-40" disabled={clearMut.isPending || papers.length === 0} onClick={clearAllPapers}>
            <Trash2 size={14} />
            清空论文
          </button>
        </div>
      </div>

      <div className="flex gap-2.5 mb-6 flex-wrap items-center bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
        <input className={`${input} w-44`} placeholder="关键词" value={draft.keyword} onChange={e => setDraft(d => ({ ...d, keyword: e.target.value }))} onKeyDown={e => e.key === 'Enter' && search()} />
        <input className={`${input} w-36`} placeholder="期刊名称" value={draft.journal} onChange={e => setDraft(d => ({ ...d, journal: e.target.value }))} onKeyDown={e => e.key === 'Enter' && search()} />
        <input className={`${input} w-24`} placeholder="年份" type="number" value={draft.year} onChange={e => setDraft(d => ({ ...d, year: e.target.value }))} onKeyDown={e => e.key === 'Enter' && search()} />
        <button className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white text-sm font-semibold rounded-xl hover:bg-orange-600 transition-colors" onClick={search}>
          <Search size={14} />
          搜索
        </button>
        <button className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-200 transition-colors" onClick={clearFilters}>
          <X size={14} />
          清空筛选
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-sm text-slate-400">加载中...</div>
      ) : papers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mb-5 ring-1 ring-slate-100">
            <FileText size={32} className="text-slate-300" />
          </div>
          <h3 className="text-base font-semibold text-slate-600 mb-2">暂无论文</h3>
          <p className="text-sm text-slate-400">先创建检索任务并执行同步，论文会显示在这里。</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">标题</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">作者</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">期刊</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">发表日期</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">IF</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">SCI升级版分区</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((paper, i) => {
                const zone = sciZone(paper)
                return (
                  <tr key={paper.id ?? i} className="border-b border-slate-100 last:border-0 hover:bg-orange-50/30 transition-colors">
                    <td className="px-4 py-3.5 max-w-xs">
                      {paper.doi ? (
                        <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:text-orange-700 hover:underline line-clamp-2 font-medium">
                          {paper.title}
                        </a>
                      ) : (
                        <span className="line-clamp-2 text-slate-800 font-medium">{paper.title}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 max-w-[180px] truncate" title={formatAuthors(paper.authors)}>
                      {shortAuthors(paper.authors)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 max-w-[160px] truncate" title={paper.journal ?? ''}>{paper.journal}</td>
                    <td className="px-4 py-3.5 text-slate-500">{displayDate(paper)}</td>
                    <td className="px-4 py-3.5">
                      {paper.impact_factor ?? <span className="text-slate-300">-</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      {zone ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${QUARTILE_COLORS[zone] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {zone}
                        </span>
                      ) : <span className="text-slate-300">-</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="px-4 py-3 text-xs text-slate-400 border-t border-slate-100 bg-slate-50">共 {papers.length} 篇论文</div>
        </div>
      )}
    </div>
  )
}
