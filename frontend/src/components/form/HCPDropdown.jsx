import { useState, useRef } from 'react'
import { useAppDispatch, useAppSelector, useHCPSearch, useClickOutside } from '../../hooks'
import { updateForm, setSelected } from '../../store/store'
import { Spinner } from '../ui'
import { clsx } from 'clsx'

export default function HCPSearchDropdown() {
  const dispatch  = useAppDispatch()
  const { search, selectHCP } = useHCPSearch()
  const searchResults = useAppSelector(s => s.hcp.searchResults)
  const loading       = useAppSelector(s => s.hcp.loading)
  const selected      = useAppSelector(s => s.hcp.selected)
  const formHcpName   = useAppSelector(s => s.interaction.form.hcp_name)

  const [query,    setQuery]    = useState(formHcpName || '')
  const [open,     setOpen]     = useState(false)
  const containerRef = useRef(null)

  useClickOutside(containerRef, () => setOpen(false))

  function handleInput(e) {
    const v = e.target.value
    setQuery(v)
    setOpen(true)
    search(v)
    // Clear selected if user is typing new name
    if (selected) {
      dispatch(setSelected(null))
      dispatch(updateForm({ hcp_id: '', hcp_name: v }))
    } else {
      dispatch(updateForm({ hcp_name: v }))
    }
  }

  function handleSelect(hcp) {
    selectHCP(hcp)
    setQuery(hcp.name)
    setOpen(false)
    dispatch(updateForm({ hcp_id: hcp.id, hcp_name: hcp.name }))
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          className={clsx(
            'form-input pr-8',
            selected && 'border-green-400 bg-green-50',
          )}
          placeholder="Search HCP by name, specialty…"
          value={query}
          onChange={handleInput}
          onFocus={() => { if (query.length > 0) setOpen(true) }}
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Spinner className="text-slate-400" />
          </div>
        )}
        {selected && !loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 text-sm">✓</div>
        )}
      </div>

      {open && searchResults.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200
                        rounded-xl shadow-xl overflow-hidden animate-fade-in">
          {searchResults.map(hcp => (
            <button
              key={hcp.id}
              onClick={() => handleSelect(hcp)}
              className="w-full flex items-start gap-3 px-4 py-3 hover:bg-brand-50
                         text-left border-b border-slate-50 last:border-0 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center
                              justify-center text-xs font-bold shrink-0 mt-0.5">
                {hcp.name.split(' ').filter(w => w.startsWith('Dr') === false).slice(0, 2).map(w => w[0]).join('')}
              </div>
              <div>
                <div className="text-[13px] font-semibold text-slate-800">{hcp.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {hcp.specialty} · {hcp.hospital}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && !loading && query.length > 1 && searchResults.length === 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200
                        rounded-xl shadow-xl px-4 py-3 text-sm text-slate-400 animate-fade-in">
          No HCPs found for "{query}"
        </div>
      )}
    </div>
  )
}
