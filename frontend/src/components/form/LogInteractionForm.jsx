import { useAppDispatch, useAppSelector, useNotification } from '../../hooks'
import {
  updateForm, resetForm, setSubmitting, setError,
  setLastSaved, setEditMode,
} from '../../store/store'
import { logInteraction, editInteraction } from '../../utils/api'
import HCPDropdown from './HCPDropdown'
import { AISuggestions, SectionHeader, Spinner } from '../ui'
import { clsx } from 'clsx'

const INTERACTION_TYPES = ['Meeting', 'Call', 'Email', 'Conference', 'Virtual Meeting']
const SENTIMENTS = [
  { value: 'Positive', icon: '😊', color: 'text-green-600' },
  { value: 'Neutral',  icon: '😐', color: 'text-slate-500' },
  { value: 'Negative', icon: '😟', color: 'text-red-500'   },
]

export default function LogInteractionForm() {
  const dispatch    = useAppDispatch()
  const notify      = useNotification()
  const form        = useAppSelector(s => s.interaction.form)
  const submitting  = useAppSelector(s => s.interaction.submitting)
  const error       = useAppSelector(s => s.interaction.error)
  const lastSaved   = useAppSelector(s => s.interaction.lastSaved)
  const editMode    = useAppSelector(s => s.interaction.editMode)
  const editId      = useAppSelector(s => s.interaction.editId)

  const set = (key, val) => dispatch(updateForm({ [key]: val }))

  async function handleSubmit() {
    if (!form.hcp_id) {
      dispatch(setError('Please select an HCP from the dropdown.'))
      return
    }
    dispatch(setError(null))
    dispatch(setSubmitting(true))
    try {
      let res
      if (editMode && editId) {
        const { hcp_id, hcp_name, source, ...editPayload } = form
        res = await editInteraction(editId, editPayload)
        notify('Interaction updated successfully!', 'success')
        dispatch(setEditMode({ active: false }))
      } else {
        res = await logInteraction({ ...form, source: 'form' })
        notify('Interaction logged successfully!', 'success')
      }
      dispatch(setLastSaved(res.data))
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to save. Check backend connection.'
      dispatch(setError(msg))
      notify(msg, 'error')
    } finally {
      dispatch(setSubmitting(false))
    }
  }

  function handleReset() {
    dispatch(resetForm())
    notify('Form cleared.', 'info')
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-5 space-y-5">

        {/* Error Banner */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200
                          text-red-700 text-sm rounded-lg animate-fade-in">
            <span>⚠</span> {error}
          </div>
        )}

        {/* ── Section 1: Interaction Details ── */}
        <div>
          <SectionHeader>Interaction Details</SectionHeader>
          <div className="space-y-3">
            <div>
              <label className="form-label">HCP Name *</label>
              <HCPDropdown />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Interaction Type</label>
                <select
                  className="form-input"
                  value={form.interaction_type}
                  onChange={e => set('interaction_type', e.target.value)}
                >
                  {INTERACTION_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Date</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="DD-MM-YYYY"
                  value={form.date}
                  onChange={e => set('date', e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={form.time}
                  onChange={e => set('time', e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Attendees</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Names of attendees…"
                  value={form.attendees}
                  onChange={e => set('attendees', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Section 2: Discussion ── */}
        <div>
          <SectionHeader>Discussion & Materials</SectionHeader>
          <div className="space-y-3">
            <div>
              <label className="form-label">Topics Discussed</label>
              <textarea
                className="form-input resize-none"
                rows={3}
                placeholder="Key discussion points, products discussed…"
                value={form.topics_discussed}
                onChange={e => set('topics_discussed', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Materials Shared</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Brochures, PDFs…"
                  value={form.materials_shared}
                  onChange={e => set('materials_shared', e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Samples Distributed</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Sample name & qty…"
                  value={form.samples_distributed}
                  onChange={e => set('samples_distributed', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Section 3: Outcomes ── */}
        <div>
          <SectionHeader>Sentiment, Outcomes & Follow-ups</SectionHeader>
          <div className="space-y-3">
            {/* Sentiment */}
            <div>
              <label className="form-label">HCP Sentiment</label>
              <div className="flex gap-4 mt-1">
                {SENTIMENTS.map(s => (
                  <label key={s.value} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="sentiment"
                      value={s.value}
                      checked={form.sentiment === s.value}
                      onChange={() => set('sentiment', s.value)}
                      className="accent-brand-600"
                    />
                    <span className={clsx('text-sm font-medium', s.color)}>
                      {s.icon} {s.value}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label">Outcomes</label>
              <textarea
                className="form-input resize-none"
                rows={2}
                placeholder="What was agreed, decided, or accomplished…"
                value={form.outcomes}
                onChange={e => set('outcomes', e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Follow-up Actions</label>
              <textarea
                className="form-input resize-none"
                rows={2}
                placeholder="Next steps, tasks, commitments…"
                value={form.follow_up_actions}
                onChange={e => set('follow_up_actions', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* AI suggestions from last save */}
        {lastSaved?.ai_suggested_followups?.length > 0 && (
          <AISuggestions suggestions={lastSaved.ai_suggested_followups} />
        )}

        {/* Saved confirmation */}
        {lastSaved && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg animate-fade-in">
            <div className="text-xs font-semibold text-green-700 mb-1">
              ✓ Interaction #{lastSaved.id} saved
            </div>
            {lastSaved.ai_summary && (
              <p className="text-xs text-green-600 leading-relaxed">{lastSaved.ai_summary}</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <button className="btn-ghost text-xs" onClick={handleReset} disabled={submitting}>
            🗑 Reset Form
          </button>
          <div className="flex gap-2">
            {editMode && (
              <button
                className="btn-secondary text-xs"
                onClick={() => dispatch(setEditMode({ active: false }))}
              >
                Cancel Edit
              </button>
            )}
            <button
              className="btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting
                ? <><Spinner /> Saving…</>
                : editMode
                  ? '✏ Update Interaction'
                  : '🖊 Log Interaction'
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
