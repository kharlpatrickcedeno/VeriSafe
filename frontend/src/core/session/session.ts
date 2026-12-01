// Owner: Common
import { createContext } from 'react'
import type { Role } from '@/core/types'

/** The phone app (/app) and the security console (/console) each have their own signed-in user. */
export type Surface = 'app' | 'console'

export const SURFACES: readonly Surface[] = ['app', 'console']

export const SURFACE_ROLE: Record<Surface, Role> = {
  app: 'CAMPUS_USER',
  console: 'SECURITY',
}

export type Sessions = Readonly<Record<Surface, number | null>>

// Sessions live in localStorage (verisafe.session.app / verisafe.session.console), so each
// window keeps its user across reloads. React (via useSession) and apiFetch read this same store.
const storageKey = (surface: Surface) => `verisafe.session.${surface}`

function read(surface: Surface): number | null {
  try {
    const raw = localStorage.getItem(storageKey(surface))
    const id = raw ? Number(raw) : NaN
    return Number.isInteger(id) ? id : null
  } catch {
    return null
  }
}

let snapshot: Sessions = { app: read('app'), console: read('console') }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

// Another window changed a session.
window.addEventListener('storage', (event) => {
  if (event.key !== null && !event.key.startsWith('verisafe.session.')) return
  snapshot = { app: read('app'), console: read('console') }
  emit()
})

export const getSessions = () => snapshot

export function subscribeSessions(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSessionUserId(surface: Surface, userId: number | null) {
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

export function surfaceFromPath(pathname = window.location.pathname): Surface {
  return pathname.startsWith('/console') ? 'console' : 'app'
}

export const SurfaceContext = createContext<Surface | null>(null)
