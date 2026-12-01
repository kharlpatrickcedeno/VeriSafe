// Owner: Common
import { useContext, useSyncExternalStore } from 'react'
import { getSessions, setSessionUserId, subscribeSessions, SurfaceContext, type Surface } from './session'

/**
 * The signed-in user id for a surface. Inside PhoneFrame/ConsoleLayout the surface is
 * automatic; elsewhere pass it, e.g. useSession('app').
 */
export function useSession(surface?: Surface) {
  const frameSurface = useContext(SurfaceContext)
  const sessions = useSyncExternalStore(subscribeSessions, getSessions)
  const resolved = surface ?? frameSurface
  if (!resolved) throw new Error('useSession() outside PhoneFrame/ConsoleLayout needs a surface, e.g. useSession("app").')

  return {
    surface: resolved,
    userId: sessions[resolved],
    setUserId: (userId: number | null) => setSessionUserId(resolved, userId),
  }
}
