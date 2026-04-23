import { useAppDispatch, useAppSelector } from '../../hooks'
import { setActiveTab } from '../../store/store'
import { clsx } from 'clsx'

const NAV = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard'      },
  { id: 'log',       icon: '🖊',  label: 'Log Interaction'},
  { id: 'history',   icon: '📋', label: 'HCP History'    },
]

export default function Sidebar() {
  const dispatch  = useAppDispatch()
  const activeTab = useAppSelector(s => s.ui.activeTab)

  return (
    <aside className="w-56 min-h-screen bg-slate-900 flex flex-col py-0 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-slate-800">
        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center
                        text-white text-sm font-black">Rx</div>
        <div>
          <div className="text-white text-[13px] font-bold leading-none">PharmaField</div>
          <div className="text-slate-500 text-[10px] mt-0.5">CRM Platform</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 pt-4 space-y-0.5">
        <div className="text-[9px] font-bold uppercase tracking-widest text-slate-600 px-2 mb-2">
          Main Menu
        </div>
        {NAV.map(item => (
          <button
            key={item.id}
            onClick={() => dispatch(setActiveTab(item.id))}
            className={clsx(
              'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium',
              'transition-all duration-150 text-left',
              activeTab === item.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800',
            )}
          >
            <span className="text-base">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 pb-4 border-t border-slate-800 pt-4">
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-purple-600
                          flex items-center justify-center text-white text-[10px] font-bold">SR</div>
          <div>
            <div className="text-slate-300 text-xs font-medium">Sales Rep</div>
            <div className="text-slate-600 text-[10px]">Field Executive</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
