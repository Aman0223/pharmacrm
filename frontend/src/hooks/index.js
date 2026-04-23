import { useDispatch, useSelector } from 'react-redux'
import { useCallback, useEffect, useRef } from 'react'
import {
  setNotification, clearNotification,
  setSearchResults, setHCPLoading, setSelected,
} from '../store/store'
import { searchHCPs } from '../utils/api'

// Typed dispatch & selector
export const useAppDispatch = () => useDispatch()
export const useAppSelector = (selector) => useSelector(selector)

// ─── Notification hook ────────────────────────────────────────────────────────
export function useNotification() {
  const dispatch = useAppDispatch()

  const notify = useCallback((message, type = 'success', duration = 3500) => {
    dispatch(setNotification({ message, type }))
    setTimeout(() => dispatch(clearNotification()), duration)
  }, [dispatch])

  return notify
}

// ─── Debounced HCP search hook ────────────────────────────────────────────────
export function useHCPSearch() {
  const dispatch = useAppDispatch()
  const timer = useRef(null)

  const search = useCallback((q) => {
    clearTimeout(timer.current)
    if (!q || q.length < 1) {
      dispatch(setSearchResults([]))
      return
    }
    dispatch(setHCPLoading(true))
    timer.current = setTimeout(async () => {
      try {
        const res = await searchHCPs(q)
        dispatch(setSearchResults(res.data))
      } catch {
        dispatch(setSearchResults([]))
      } finally {
        dispatch(setHCPLoading(false))
      }
    }, 300)
  }, [dispatch])

  const selectHCP = useCallback((hcp) => {
    dispatch(setSelected(hcp))
    dispatch(setSearchResults([]))
  }, [dispatch])

  return { search, selectHCP }
}

// ─── Click-outside hook ───────────────────────────────────────────────────────
export function useClickOutside(ref, callback) {
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) callback()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [ref, callback])
}
