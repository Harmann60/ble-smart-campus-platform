import { useDemo, demoMode, demoFeed } from './demo'
import { useEffect, useState } from 'react'
import axios from 'axios'
import API_BASE from './api'

// Keep the last successful response through transient failures. Only schedule
// the next read after this one settles, even on a slow connection.
export function useFeed(path, interval = 5000, unwrap = false) {
  const demo = useDemo()
  const [state, setState] = useState({ rows: null, error: false })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (demoMode) return
    const controller = new AbortController()
    let timer
    async function refresh() {
      try {
        const { data } = await axios.get(API_BASE + path, { signal: controller.signal, timeout: 12000 })
        const rows = unwrap ? data.data : data
        if (!Array.isArray(rows)) throw new Error('Invalid feed')
        if (!controller.signal.aborted) setState({ rows, error: false })
      } catch {
        if (!controller.signal.aborted) setState((previous) => ({ ...previous, error: true }))
      }
      if (!controller.signal.aborted) timer = setTimeout(refresh, interval)
    }
    refresh()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [path, interval, unwrap, version])
  if (demo) return { rows: demoFeed(demo, path), error: false, refresh: () => {} }
  return { ...state, refresh: () => setVersion((v) => v + 1) }
}
