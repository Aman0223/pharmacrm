import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// ─── HCP ─────────────────────────────────────────────────────────────────────
export const searchHCPs   = (q = '')    => api.get(`/hcp/search?q=${encodeURIComponent(q)}`)
export const listHCPs     = ()          => api.get('/hcp/')
export const getHCP       = (id)        => api.get(`/hcp/${id}`)
export const createHCP    = (data)      => api.post('/hcp/', data)

// ─── Interactions ─────────────────────────────────────────────────────────────
export const logInteraction  = (data)   => api.post('/interactions/log-interaction', data)
export const editInteraction = (id, data) => api.put(`/interactions/edit-interaction/${id}`, data)
export const getHCPHistory   = (hcpId)  => api.get(`/interactions/hcp-history/${hcpId}`)
export const getAllInteractions = ()     => api.get('/interactions/all')
export const getInteraction  = (id)     => api.get(`/interactions/${id}`)

// ─── Chat / Agent ─────────────────────────────────────────────────────────────
export const chatProcess     = (data)   => api.post('/chat/chat-process', data)
export const listTools       = ()       => api.get('/chat/tools')

export default api
