import { NavLink, Outlet } from 'react-router-dom'
import { Settings, ListChecks, FileText, RefreshCw, BookOpen } from 'lucide-react'
import { clsx } from 'clsx'

const nav = [
  { to: '/tasks', label: '检索任务', icon: ListChecks },
  { to: '/papers', label: '论文列表', icon: FileText },
  { to: '/sync-jobs', label: '同步记录', icon: RefreshCw },
  { to: '/settings', label: '系统设置', icon: Settings },
]

export default function Layout() {
  return (
    <div className="flex h-screen bg-slate-50">
      <aside className="w-56 shrink-0 bg-slate-900 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-orange-500 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/30">
              <BookOpen size={14} className="text-white" />
            </div>
            <div>
              <span className="font-bold text-white text-sm tracking-wide">Paper Catch</span>
              <p className="text-xs text-slate-500 leading-none mt-0.5">论文同步助手</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/25'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
                )
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-slate-700/60">
          <p className="text-xs text-slate-600 text-center">WoS · EasyScholar</p>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
