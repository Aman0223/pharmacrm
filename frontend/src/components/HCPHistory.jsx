import { useState } from 'react'
import { searchHCPs, getHCPHistory } from '../utils/api'
import { SentimentBadge, TypeBadge, EmptyState, Spinner, AISuggestions } from './ui'

export default function HCPHistory() {
  const [query,        setQuery]        = useState('')
  const [hcpResults,   setHcpResults]   = useState([])
  const [selectedHCP,  setSelectedHCP]  = useState(null)
  const [interactions, setInteractions] = useState([])
  const [searching,    setSearching]    = useState(false)
  const [loadingHist,  setLoadingHist]  = useState(false)
  const [expanded,     setExpanded]     = useState(null)

  async function handleSearch(q) {
    setQuery(q)
    if (q.length < 1) { setHcpResults([]); return }
    setSearching(true)
    try {
      const res = await searchHCPs(q)
      setHcpResults(res.data)
    } finally {
      setSearching(false)
    }
  }

  async function loadHistory(hcp) {
    setSelectedHCP(hcp)
    setHcpResults([])
    setQuery(hcp.name)
    setLoadingHist(true)
    try {
      const res = await getHCPHistory(hcp.id)
      setInteractions(res.data)
    } finally {
      setLoadingHist(false)
    }
  }

  return (
    <div className="p-5 space-y-4 overflow-y-auto h-full">
      <div>
        <h2 className="text-sm font-bold text-slate-800 mb-0.5">HCP Interaction History</h2>
        <p className="text-xs text-slate-400">Search an HCP to view their full interaction timeline.</p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <input
          type="text"
          className="form-input pr-8"
          placeholder="Search HCP by name…"
          value={query}
          onChange={e => handleSearch(e.target.value)}
        />
        {searching && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Spinner className="text-slate-400" />
          </div>
        )}
        {hcpResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border
                          border-slate-200 rounded-xl shadow-xl overflow-hidden animate-fade-in">
            {hcpResults.map(h => (
              <button key={h.id} onClick={() => loadHistory(h)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-brand-50
                           text-left border-b border-slate-50 last:border-0">
                <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 text-xs
                                font-bold flex items-center justify-center shrink-0">
                  {h.name.split(' ').slice(-2).map(w => w[0]).join('')}
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-slate-800">{h.name}</div>
                  <div className="text-[11px] text-slate-400">{h.specialty} · {h.hospital}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* HCP Card */}
      {selectedHCP && (
        <div className="card p-4 flex items-center gap-4 animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-400 to-purple-500
                          text-white font-bold text-sm flex items-center justify-center shrink-0">
            {selectedHCP.name.split(' ').slice(-2).map(w => w[0]).join('')}
          </div>
          <div className="flex-1">
            <div className="text-sm font-bold text-slate-800">{selectedHCP.name}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {selectedHCP.specialty} · {selectedHCP.hospital}
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-brand-600">{interactions.length}</div>
            <div className="text-[10px] text-slate-400">Interactions</div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loadingHist && (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" className="text-brand-500" />
        </div>
      )}

      {/* Timeline */}
      {!loadingHist && selectedHCP && interactions.length === 0 && (
        <EmptyState
          icon="📭"
          title="No interactions found"
          subtitle={`No interactions recorded for ${selectedHCP.name} yet.`}
        />
      )}

      {interactions.length > 0 && (
        <div className="space-y-2">
          {interactions.map((item, idx) => (
            <div key={item.id} className="card overflow-hidden animate-fade-in">
              <button
                onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50
                           transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 text-xs font-bold
                                  flex items-center justify-center shrink-0">
                    {interactions.length - idx}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-slate-800">
                        {item.date}  {item.time && `· ${item.time}`}
                      </span>
                      <TypeBadge type={item.interaction_type} />
                      <SentimentBadge sentiment={item.sentiment} />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">
                      {item.topics_discussed || 'No topics recorded'}
                    </p>
                  </div>
                </div>
                <span className="text-slate-400 text-xs">
                  {expanded === item.id ? '▲' : '▼'}
                </span>
              </button>

              {expanded === item.id && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3 animate-fade-in">
                  {[
                    { label: 'Topics Discussed',    val: item.topics_discussed },
                    { label: 'Materials Shared',    val: item.materials_shared },
                    { label: 'Samples Distributed', val: item.samples_distributed },
                    { label: 'Outcomes',            val: item.outcomes },
                    { label: 'Follow-up Actions',   val: item.follow_up_actions },
                  ].filter(f => f.val?.trim()).map(f => (
                    <div key={f.label}>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {f.label}
                      </div>
                      <p className="text-xs text-slate-700 mt-0.5">{f.val}</p>
                    </div>
                  ))}

                  {item.ai_summary && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-brand-500">
                        AI Summary
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 italic">{item.ai_summary}</p>
                    </div>
                  )}
                  <AISuggestions suggestions={item.ai_suggested_followups || []} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
