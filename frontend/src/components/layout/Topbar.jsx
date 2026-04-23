import { useAppSelector } from '../../hooks'

const TITLES = {
  dashboard: { title: 'Dashboard',       sub: 'Overview & recent activity' },
  log:       { title: 'Log Interaction', sub: 'Record a new HCP interaction' },
  history:   { title: 'HCP History',     sub: 'Past interactions timeline' },
}

export default function Topbar() {
  const activeTab = useAppSelector(s => s.ui.activeTab)
  const { title, sub } = TITLES[activeTab] || TITLES.log

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center
                        justify-between shrink-0 z-10">
      <div>
        <h1 className="text-[15px] font-bold text-slate-800 leading-none">{title}</h1>
        <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-slate-400">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
          })}
        </span>
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-purple-600
                        flex items-center justify-center text-white text-[10px] font-bold">
          SR
        </div>
      </div>
    </header>
  )
}
