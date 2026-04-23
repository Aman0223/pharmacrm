import { useEffect, useState } from 'react'
import { useAppDispatch, useNotification } from '../hooks'
import { setActiveTab, updateForm, setSelected, setEditMode } from '../store/store'
import { getAllInteractions } from '../utils/api'
import { StatCard, SentimentBadge, TypeBadge, EmptyState, Spinner } from './ui'

export default function Dashboard() {
  const dispatch = useAppDispatch()
  const notify   = useNotification()
  const [interactions, setInteractions] = useState([])
  const [loading,      setLoading]      = useState(true)

  useEffect(() => {
    getAllInteractions()
      .then(r => setInteractions(r.data))
      .catch(() => notify('Failed to load interactions.', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const stats = [
    { icon: '🤝', label: 'Total Interactions', value: interactions.length,                                                           color: 'blue'   },
    { icon: '😊', label: 'Positive Sentiment',  value: interactions.filter(i => i.sentiment === 'Positive').length,                  color: 'green'  },
    { icon: '😟', label: 'Negative Sentiment',  value: interactions.filter(i => i.sentiment === 'Negative').length,                  color: 'amber'  },
    { icon: '📅', label: 'Follow-ups Pending',  value: interactions.filter(i => i.follow_up_actions?.trim()).length,                 color: 'purple' },
  ]

  function handleEdit(interaction) {
    dispatch(updateForm({
      hcp_id:             interaction.hcp_id,
      hcp_name:           interaction.hcp?.name || '',
      interaction_type:   interaction.interaction_type,
      date:               interaction.date,
      time:               interaction.time,
      attendees:          interaction.attendees,
      topics_discussed:   interaction.topics_discussed,
      materials_shared:   interaction.materials_shared,
      samples_distributed:interaction.samples_distributed,
      sentiment:          interaction.sentiment,
      outcomes:           interaction.outcomes,
      follow_up_actions:  interaction.follow_up_actions,
    }))
    if (interaction.hcp) dispatch(setSelected(interaction.hcp))
    dispatch(setEditMode({ active: true, id: interaction.id }))
    dispatch(setActiveTab('log'))
    notify('Interaction loaded for editing.', 'info')
  }

  return (
    <div className="p-5 space-y-5 overflow-y-auto h-full">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Good day! 👋</h2>
          <p className="text-sm text-slate-400 mt-0.5">Here's your interaction summary</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => dispatch(setActiveTab('log'))}
        >
          + Log Interaction
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s, i) => <StatCard key={i} {...s} />)}
      </div>

      {/* Interactions Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <span className="text-sm font-semibold text-slate-800">Recent Interactions</span>
          {loading && <Spinner className="text-slate-400" />}
        </div>

        {!loading && interactions.length === 0 && (
          <EmptyState
            icon="📭"
            title="No interactions yet"
            subtitle="Log your first HCP interaction using the form or AI chat."
            action={
              <button className="btn-primary text-xs" onClick={() => dispatch(setActiveTab('log'))}>
                Log First Interaction
              </button>
            }
          />
        )}

        {interactions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-3">HCP</th>
                  <th className="text-left px-4 py-3">Type</th>
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Sentiment</th>
                  <th className="text-left px-4 py-3">Topics</th>
                  <th className="text-left px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {interactions.map(i => (
                  <tr key={i.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 text-[13px]">
                        {i.hcp?.name || `HCP #${i.hcp_id}`}
                      </div>
                      <div className="text-[11px] text-slate-400">{i.hcp?.specialty}</div>
                    </td>
                    <td className="px-4 py-3"><TypeBadge type={i.interaction_type} /></td>
                    <td className="px-4 py-3 text-[12px] text-slate-600">{i.date}</td>
                    <td className="px-4 py-3"><SentimentBadge sentiment={i.sentiment} /></td>
                    <td className="px-4 py-3 max-w-[200px]">
                      <p className="text-[12px] text-slate-600 truncate">
                        {i.topics_discussed || <span className="text-slate-300">—</span>}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleEdit(i)}
                        className="btn-ghost text-xs py-1 px-2"
                      >
                        ✏ Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
