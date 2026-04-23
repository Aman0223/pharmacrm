import { useAppDispatch, useAppSelector } from '../../hooks'
import { setMobileView } from '../../store/store'
import LogInteractionForm from './LogInteractionForm'
import ChatPanel from '../chat/ChatPanel'
import { clsx } from 'clsx'

export default function LogInteractionScreen() {
  const dispatch    = useAppDispatch()
  const mobileView  = useAppSelector(s => s.ui.mobileView)
  const editMode    = useAppSelector(s => s.interaction.editMode)

  return (
    <div className="flex flex-col h-full">
      {/* Edit mode banner */}
      {editMode && (
        <div className="mx-4 mt-4 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg
                        text-sm text-amber-800 font-medium flex items-center gap-2 animate-fade-in">
          ✏️ You are editing an existing interaction. Make changes and click "Update Interaction".
        </div>
      )}

      {/* Mobile tab switcher */}
      <div className="flex md:hidden mx-4 mt-4 bg-slate-100 rounded-lg p-1 gap-1">
        {['form', 'chat'].map(v => (
          <button
            key={v}
            onClick={() => dispatch(setMobileView(v))}
            className={clsx(
              'flex-1 py-2 text-xs font-semibold rounded-md transition-all capitalize',
              mobileView === v
                ? 'bg-white text-brand-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {v === 'form' ? '📋 Form' : '🤖 AI Chat'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 flex gap-0 overflow-hidden p-4 pt-3">
        {/* Form Panel */}
        <div className={clsx(
          'flex flex-col min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden',
          'md:flex md:w-[55%]',
          mobileView === 'form' ? 'flex w-full' : 'hidden',
        )}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100
                          bg-slate-50 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-base">📋</span>
              <div>
                <div className="text-[13px] font-semibold text-slate-800">Structured Form</div>
                <div className="text-[10px] text-slate-400">Fill fields manually</div>
              </div>
            </div>
          </div>
          <LogInteractionForm />
        </div>

        {/* Divider */}
        <div className="hidden md:flex items-center justify-center w-4 shrink-0">
          <div className="w-px h-full bg-slate-200" />
        </div>

        {/* Chat Panel */}
        <div className={clsx(
          'flex flex-col min-w-0',
          'md:flex md:flex-1',
          mobileView === 'chat' ? 'flex w-full' : 'hidden',
        )}>
          <ChatPanel />
        </div>
      </div>
    </div>
  )
}
