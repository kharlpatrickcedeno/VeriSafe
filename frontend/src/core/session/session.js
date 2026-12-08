// Owner: Common
import { createContext } from 'react'

/** The phone app (/app) and the security console (/console) each have their own signed-in user. */
export const SURFACES = ['app', 'console']

export const SURFACE_ROLE = {
  app: 'CAMPUS_USER',
  console: 'SECURITY',
}

// Sessions live in localStorage (verisafe.session.app / verisafe.session.console), so each
// window keeps its user across reloads. React (via useSession) and apiFetch read this same store.
const storageKey = (surface) => `verisafe.session.${surface}`

function read(surface) {
  try {
    const raw = localStorage.getItem(storageKey(surface))
    const id = raw ? Number(raw) : NaN
    return Number.isInteger(id) ? id : null
  } catch {
    return null
  }
}

let snapshot = { app: read('app'), console: read('console') }
const listeners = new Set()
const emit = () => listeners.forEach((listener) => listener())

// Another window changed a session.
window.addEventListener('storage', (event) => {
  if (event.key !== null && !event.key.startsWith('verisafe.session.')) return
  snapshot = { app: read('app'), console: read('console') }
  emit()
})

export const getSessions = () => snapshot

export function subscribeSessions(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSessionUserId(surface, userId) {
  if (snapshot[surface] === userId) return
  try {
    if (userId == null) localStorage.removeItem(storageKey(surface))
    else localStorage.setItem(storageKey(surface), String(userId))
  } catch {
    // Storage blocked (private window): the session lasts until the page reloads.
  }
  snapshot = { ...snapshot, [surface]: userId }
  emit()
}

export function clearSessions() {
  setSessionUserId('app', null)
  setSessionUserId('console', null)
}

export function surfaceFromPath(pathname = window.location.pathname) {
  return pathname.startsWith('/console') ? 'console' : 'app'
}

export const SurfaceContext = createContext(null)
