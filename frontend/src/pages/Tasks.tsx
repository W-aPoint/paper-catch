import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listTasks, deleteTask, updateTask } from '@/api/tasks'
import { syncTaskBackground } from '@/api/sync'
import type { Task } from '@/types'
import { Plus, Pencil, Trash2, Play, ToggleLeft, ToggleRight, ClipboardList, RefreshCw } from 'lucide-react'

export default function Tasks() {
  const qc = useQueryClient()
  const { data: tasks = [], isLoading } = useQuery({ queryKey: ['tasks'], queryFn: listTasks })

  const deleteMut = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      updateTask(id, { enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const syncMut = useMutation({
    mutationFn: (taskId: string) => syncTaskBackground(taskId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sync-jobs'] }),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <RefreshCw size={15} className="animate-spin" />
          加载中…
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">检索任务</h1>
          <p className="text-sm text-slate-400 mt-1">管理你的 PubMed / Web of Science 检索配置</p>
        </div>
        <Link
          to="/tasks/new"
          className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-xl hover:bg-orange-600 transition-colors shadow-sm shadow-orange-200"
        >
          <Plus size={15} />
          新建任务
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 bg-orange-50 rounded-3xl flex items-center justify-center mb-5 ring-1 ring-orange-100">
            <ClipboardList size={32} className="text-orange-400" />
          </div>
          <h3 className="text-base font-semibold text-slate-700 mb-2">还没有检索任务</h3>
          <p className="text-sm text-slate-400 mb-5 max-w-xs">
            创建你的第一个 WoS 检索任务，配置检索条件后即可自动同步论文
          </p>
          <Link
            to="/tasks/new"
            className="px-5 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-xl hover:bg-orange-600 transition-colors"
          >
            创建第一个任务
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task: Task) => (
            <div
              key={task.id}
              className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-150"
            >
              <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center shrink-0">
                <ClipboardList size={18} className="text-orange-500" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900 text-sm">{task.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200 font-medium">
                    {task.source === 'wos' ? 'WoS' : 'PubMed'}
                  </span>
                  {!task.enabled && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-medium">
                      已禁用
                    </span>
                  )}
                  {task.auto_sync_enabled && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200 font-medium">
                      自动同步
                    </span>
                  )}
                </div>
                {task.description && (
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{task.description}</p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  title={task.enabled ? '禁用任务' : '启用任务'}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
                  onClick={() => toggleMut.mutate({ id: task.id, enabled: !task.enabled })}
                >
                  {task.enabled
                    ? <ToggleRight size={20} className="text-orange-500" />
                    : <ToggleLeft size={20} />}
                </button>
                <button
                  title="立即同步（后台）"
                  className="p-1.5 rounded-lg hover:bg-orange-50 text-slate-400 hover:text-orange-500 transition-colors"
                  onClick={() => syncMut.mutate(task.id)}
                >
                  <Play size={15} />
                </button>
                <Link
                  to={`/tasks/${task.id}/edit`}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
                >
                  <Pencil size={15} />
                </Link>
                <button
                  title="删除任务"
                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                  onClick={() => {
                    if (confirm(`确认删除任务「${task.name}」？此操作不可撤销。`)) {
                      deleteMut.mutate(task.id)
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
