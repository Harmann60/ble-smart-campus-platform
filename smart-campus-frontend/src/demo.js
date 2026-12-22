import { useSyncExternalStore } from 'react'
import { advance, createSimulation, saveRoster, startClass, stopClass } from './simulation'

export const demoMode = import.meta.env.VITE_DEMO_MODE !== 'false'
let current = demoMode ? createSimulation() : null
const listeners = new Set()
function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function useDemo() {
  return useSyncExternalStore(subscribe, () => current)
}
function publish(state) {
  current = state
  listeners.forEach((fn) => fn())
}
export function startDemoClock() {
  if (!demoMode) return
  const timer = setInterval(() => {
    if (!current.paused) publish(advance(current))
  }, 3000)
  return () => clearInterval(timer)
}
export function toggleDemo() {
  publish({ ...current, paused: !current.paused })
}
export function stepDemo() {
  publish(advance(current))
}

export function demoFeed(demo, path) {
  switch (path) {
    case '/api/nfc/logs':
      return demo.payments
    case '/api/library/transactions':
      return demo.loans
    case '/api/attendance/logs':
      return demo.active ? [demo.active, ...demo.history] : demo.history
    case '/api/ble/live-radar':
      return demo.radar
    default:
      throw new Error('Unsupported demo feed ' + path)
  }
}

// Simulated actions only change this tab. No network fallback on unhandled requests.
export function demoAction(path, body) {
  const now = Date.now()
  switch (path) {
    case '/api/session/start':
      publish(startClass(current, body, now))
      return current.active
    case '/api/session/stop':
      publish(stopClass(current, now))
      break
    case '/api/attendance/save':
    case '/api/attendance/logs':
      publish(saveRoster(current, body.session_id, body.attendance))
      break
    case '/api/attendance/delete':
      publish({
        ...current,
        history: current.history.filter((s) => !body.session_ids.includes(s.id)),
        ...(body.session_ids.includes(current.active?.id) ? { active: null, radar: [] } : {}),
      })
      break
    case '/api/library/clear-fine':
      publish({
        ...current,
        loans: current.loans.map((b) => (b.id === body.id ? { ...b, fine_amount: 0 } : b)),
      })
      break
    default:
      throw new Error('Unsupported demo action ' + path)
  }
}
