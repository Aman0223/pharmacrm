import { clsx } from 'clsx'

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 'sm', className = '' }) {
  const sz = size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-8 h-8'
  return (
    <div className={clsx(
      sz, 'rounded-full border-2 border-current border-t-transparent animate-spin', className
    )} />
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────
export function SentimentBadge({ sentiment }) {
  const map = {
    Positive: 'badge-green',
    Neutral:  'badge-slate',
    Negative: 'badge-red',
  }
  const icon = { Positive: '😊', Neutral: '😐', Negative: '😟' }
  return (
    <span className={map[sentiment] || 'badge-slate'}>
      {icon[sentiment]} {sentiment}
    </span>
  )
}

export function TypeBadge({ type }) {
  return <span className="badge-blue">{type}</span>
}

// ─── Toast Notification ───────────────────────────────────────────────────────
export function Toast({ notification }) {
  if (!notification) return null
  const styles = {
    success: 'bg-green-600 text-white',
    error:   'bg-red-600 text-white',
    info:    'bg-brand-600 text-white',
    warning: 'bg-amber-500 text-white',
  }
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' }
  return (
    <div className={clsx(
      'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl',
      'text-sm font-semibold animate-slide-up max-w-sm',
      styles[notification.type] || styles.info
    )}>
      <span className="text-base">{icons[notification.type]}</span>
      <span>{notification.message}</span>
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-sm font-semibold text-slate-700 mb-1">{title}</h3>
      <p className="text-xs text-slate-400 mb-4 max-w-xs">{subtitle}</p>
      {action}
    </div>
  )
}

// ─── Section Header ───────────────────────────────────────────────────────────
export function SectionHeader({ children }) {
  return (
    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 pb-1 border-b border-slate-100">
      {children}
    </div>
  )
}

// ─── AI Suggestions panel ─────────────────────────────────────────────────────
export function AISuggestions({ suggestions = [] }) {
  if (!suggestions.length) return null
  return (
    <div className="mt-3 p-3 bg-brand-50 border border-brand-100 rounded-lg animate-fade-in">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-brand-600 mb-2">
        <span>🤖</span> AI Suggested Follow-ups
      </div>
      <ul className="space-y-1">
        {suggestions.map((s, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-brand-800">
            <span className="text-brand-500 font-bold mt-0.5">→</span>
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ icon, label, value, color = 'blue' }) {
  const colors = {
    blue:   'bg-blue-50 text-blue-700',
    green:  'bg-green-50 text-green-700',
    amber:  'bg-amber-50 text-amber-700',
    purple: 'bg-purple-50 text-purple-700',
  }
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center text-xl', colors[color])}>
        {icon}
      </div>
      <div>
        <div className="text-xl font-bold text-slate-800">{value}</div>
        <div className="text-xs text-slate-500">{label}</div>
      </div>
    </div>
  )
}
