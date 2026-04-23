import { configureStore, createSlice } from '@reduxjs/toolkit'

// ─── HCP Slice ────────────────────────────────────────────────────────────────
const hcpSlice = createSlice({
  name: 'hcp',
  initialState: {
    list: [],
    selected: null,
    searchResults: [],
    loading: false,
  },
  reducers: {
    setHCPs:         (s, a) => { s.list = a.payload },
    setSelected:     (s, a) => { s.selected = a.payload },
    setSearchResults:(s, a) => { s.searchResults = a.payload },
    setHCPLoading:   (s, a) => { s.loading = a.payload },
  },
})

// ─── Interaction Slice ────────────────────────────────────────────────────────
const interactionSlice = createSlice({
  name: 'interaction',
  initialState: {
    list: [],
    current: null,
    lastSaved: null,
    loading: false,
    submitting: false,
    error: null,
    editMode: false,
    editId: null,
    // form state
    form: {
      hcp_id: '',
      hcp_name: '',
      interaction_type: 'Meeting',
      date: new Date().toLocaleDateString('en-GB').split('/').join('-'),
      time: new Date().toTimeString().slice(0, 5),
      attendees: '',
      topics_discussed: '',
      materials_shared: '',
      samples_distributed: '',
      sentiment: 'Neutral',
      outcomes: '',
      follow_up_actions: '',
    },
  },
  reducers: {
    setInteractions:  (s, a) => { s.list = a.payload },
    setLastSaved:     (s, a) => { s.lastSaved = a.payload },
    setLoading:       (s, a) => { s.loading = a.payload },
    setSubmitting:    (s, a) => { s.submitting = a.payload },
    setError:         (s, a) => { s.error = a.payload },
    setEditMode:      (s, a) => { s.editMode = a.payload.active; s.editId = a.payload.id ?? null },
    updateForm:       (s, a) => { s.form = { ...s.form, ...a.payload } },
    resetForm:        (s) => {
      s.form = {
        hcp_id: '', hcp_name: '', interaction_type: 'Meeting',
        date: new Date().toLocaleDateString('en-GB').split('/').join('-'),
        time: new Date().toTimeString().slice(0, 5),
        attendees: '', topics_discussed: '', materials_shared: '',
        samples_distributed: '', sentiment: 'Neutral',
        outcomes: '', follow_up_actions: '',
      }
      s.editMode = false
      s.editId = null
      s.lastSaved = null
      s.error = null
    },
    fillFormFromAI:   (s, a) => {
      const d = a.payload
      s.form = {
        ...s.form,
        interaction_type:   d.interaction_type   || s.form.interaction_type,
        date:               d.date               || s.form.date,
        time:               d.time               || s.form.time,
        attendees:          d.attendees          || s.form.attendees,
        topics_discussed:   d.topics_discussed   || s.form.topics_discussed,
        materials_shared:   d.materials_shared   || s.form.materials_shared,
        samples_distributed:d.samples_distributed|| s.form.samples_distributed,
        sentiment:          d.sentiment          || s.form.sentiment,
        outcomes:           d.outcomes           || s.form.outcomes,
        follow_up_actions:  d.follow_up_actions  || s.form.follow_up_actions,
      }
    },
  },
})

// ─── Chat Slice ───────────────────────────────────────────────────────────────
const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [
      {
        id: 1,
        role: 'assistant',
        content: "Hi! I'm your AI assistant. You can tell me about an HCP interaction in plain English and I'll structure it for you. Try: \"Met Dr. Sharma today, discussed oncology product efficacy. She was positive and requested more clinical data.\"",
        timestamp: new Date().toISOString(),
      },
    ],
    loading: false,
    lastExtracted: null,
  },
  reducers: {
    addMessage:      (s, a) => { s.messages.push(a.payload) },
    setChatLoading:  (s, a) => { s.loading = a.payload },
    setLastExtracted:(s, a) => { s.lastExtracted = a.payload },
    clearChat:       (s) => {
      s.messages = [{
        id: 1, role: 'assistant',
        content: "Chat cleared. How can I help you log an HCP interaction?",
        timestamp: new Date().toISOString(),
      }]
      s.lastExtracted = null
    },
  },
})

// ─── UI Slice ─────────────────────────────────────────────────────────────────
const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    activeTab: 'log',        // 'log' | 'history' | 'dashboard'
    mobileView: 'form',      // 'form' | 'chat'
    notification: null,      // { type, message }
    sidebarOpen: true,
  },
  reducers: {
    setActiveTab:    (s, a) => { s.activeTab = a.payload },
    setMobileView:   (s, a) => { s.mobileView = a.payload },
    setNotification: (s, a) => { s.notification = a.payload },
    clearNotification:(s)   => { s.notification = null },
    toggleSidebar:   (s)    => { s.sidebarOpen = !s.sidebarOpen },
  },
})

// ─── Export actions ───────────────────────────────────────────────────────────
export const { setHCPs, setSelected, setSearchResults, setHCPLoading } = hcpSlice.actions
export const {
  setInteractions, setLastSaved, setLoading, setSubmitting,
  setError, setEditMode, updateForm, resetForm, fillFormFromAI,
} = interactionSlice.actions
export const { addMessage, setChatLoading, setLastExtracted, clearChat } = chatSlice.actions
export const { setActiveTab, setMobileView, setNotification, clearNotification, toggleSidebar } = uiSlice.actions

// ─── Store ────────────────────────────────────────────────────────────────────
export const store = configureStore({
  reducer: {
    hcp:         hcpSlice.reducer,
    interaction: interactionSlice.reducer,
    chat:        chatSlice.reducer,
    ui:          uiSlice.reducer,
  },
})
