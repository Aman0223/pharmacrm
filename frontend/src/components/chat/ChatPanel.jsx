import { useState, useRef, useEffect } from 'react'
import { useAppDispatch, useAppSelector, useNotification } from '../../hooks'
import {
  addMessage, setChatLoading, setLastExtracted, clearChat,
  fillFormFromAI, setActiveTab,
} from '../../store/store'
import { chatProcess } from '../../utils/api'
import { Spinner } from '../ui'
import { clsx } from 'clsx'

const QUICK_PROMPTS = [
  'Met Dr. Sharma today, discussed Oncology product efficacy. She was positive.',
  'Called Dr. Patel, requested clinical trial data for cardiology drug.',
  'Get sentiment for: doctor seemed interested but worried about side effects.',
  'What should I prepare for my next visit with Dr. Singh?',
]

function TypingIndicator() {
  return (
    <div className="flex gap-1 items-center px-4 py-3 bg-slate-100 rounded-2xl bubble-ai
                    w-fit animate-fade-in">
      <div className="typing-dot" />
      <div className="typing-dot" />
      <div className="typing-dot" />
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={clsx('flex flex-col animate-slide-up', isUser ? 'items-end' : 'items-start')}>
      <div className={clsx(
        'max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
        isUser
          ? 'bg-brand-600 text-white bubble-user'
          : 'bg-slate-100 text-slate-800 bubble-ai',
      )}>
        {msg.content}

        {/* Tool result badge */}
        {msg.tool_used && (
          <div className="mt-2 pt-2 border-t border-white/20 text-[10px] font-semibold opacity-80">
            🔧 Tool: {msg.tool_used.replace(/_/g, ' ')}
          </div>
        )}

        {/* Form fill button */}
        {msg.extracted_data && (
          <FillFormButton data={msg.extracted_data} />
        )}
      </div>
      <span className="text-[10px] text-slate-400 mt-1 px-1">
        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  )
}

function FillFormButton({ data }) {
  const dispatch = useAppDispatch()
  const notify   = useNotification()
  const [filled, setFilled] = useState(false)

  function fill() {
    dispatch(fillFormFromAI(data))
    dispatch(setActiveTab('log'))
    setFilled(true)
    notify('Form auto-filled from AI extraction!', 'success')
  }

  return (
    <button
      onClick={fill}
      disabled={filled}
      className={clsx(
        'mt-2 w-full text-[11px] font-semibold py-1.5 px-3 rounded-lg transition-all',
        filled
          ? 'bg-green-500 text-white cursor-default'
          : 'bg-white/20 hover:bg-white/30 text-white border border-white/30',
      )}
    >
      {filled ? '✓ Form Filled' : '⬆ Auto-fill Form'}
    </button>
  )
}

export default function ChatPanel() {
  const dispatch   = useAppDispatch()
  const notify     = useNotification()
  const messages   = useAppSelector(s => s.chat.messages)
  const loading    = useAppSelector(s => s.chat.loading)
  const [input, setInput] = useState('')
  const bottomRef  = useRef(null)
  const inputRef   = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(text) {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')

    const userMsg = {
      id: Date.now(), role: 'user',
      content: msg, timestamp: new Date().toISOString(),
    }
    dispatch(addMessage(userMsg))
    dispatch(setChatLoading(true))

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }))
      const { data } = await chatProcess({ message: msg, history })

      const aiMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        tool_used: data.tool_used,
        extracted_data: data.extracted_data,
        suggested_followups: data.suggested_followups,
      }
      dispatch(addMessage(aiMsg))
      if (data.extracted_data) dispatch(setLastExtracted(data.extracted_data))
    } catch (err) {
      dispatch(addMessage({
        id: Date.now() + 1, role: 'assistant',
        content: '⚠️ Could not reach the AI backend. Make sure the server is running on port 8000.',
        timestamp: new Date().toISOString(),
      }))
    } finally {
      dispatch(setChatLoading(false))
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200
                    shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600
                          flex items-center justify-center text-sm">🤖</div>
          <div>
            <div className="text-white text-[13px] font-semibold leading-none">AI Assistant</div>
            <div className="text-slate-400 text-[10px] mt-0.5">LangGraph · gemma2-9b-it</div>
          </div>
        </div>
        <button
          onClick={() => dispatch(clearChat())}
          className="text-slate-500 hover:text-slate-300 text-xs transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map(msg => <Message key={msg.id} msg={msg} />)}
        {loading && (
          <div className="flex items-start">
            <TypingIndicator />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-3 pb-2 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p, i) => (
          <button
            key={i}
            onClick={() => send(p)}
            disabled={loading}
            className="text-[10px] px-2.5 py-1 bg-brand-50 text-brand-700 border border-brand-100
                       rounded-full hover:bg-brand-100 transition-colors disabled:opacity-40 truncate
                       max-w-[200px]"
          >
            {p.slice(0, 32)}…
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="px-3 pb-3 flex gap-2 items-end shrink-0">
        <textarea
          ref={inputRef}
          rows={1}
          className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl
                     resize-none focus:outline-none focus:ring-2 focus:ring-brand-500
                     focus:border-transparent transition-all placeholder-slate-400 max-h-28"
          placeholder='Describe your interaction… "Met Dr. Sharma, discussed…"'
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className={clsx(
            'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all',
            loading || !input.trim()
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm active:scale-95',
          )}
        >
          {loading ? <Spinner size="sm" /> : <span className="text-sm font-bold">↑</span>}
        </button>
      </div>
    </div>
  )
}
