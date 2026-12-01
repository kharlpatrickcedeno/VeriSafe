// Owner: Common
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useUsers } from '@/core/api/users'
import {
  getSessions,
  setSessionUserId,
  subscribeSessions,
  SURFACE_ROLE,
  SURFACES,
  SurfaceContext,
  type Surface,
} from './session'

/**
 * Stand-in for login: the "Sign in as" picker sets the user per surface, defaulting to the
 * first seeded user of the right role. Gavin's account feature replaces how a session is set
 * (this provider and UserSwitcher); useSession() stays the same for everyone.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const sessions = useSyncExternalStore(subscribeSessions, getSessions)
  const users = useUsers()

  // Different user, different data: drop cached queries except the user list.
  useEffect(
    () =>
      subscribeSessions(() => {
        void queryClient.resetQueries({ predicate: (query) => query.queryKey[0] !== 'users' })
      }),
    [queryClient],
  )

  // No valid user for a surface (first visit, or the database was reset): pick the first of its role.
  useEffect(() => {
    if (!users.data) return
    for (const surface of SURFACES) {
      const role = SURFACE_ROLE[surface]
      if (users.data.find((u) => u.userId === sessions[surface])?.role === role) continue
      setSessionUserId(surface, users.data.find((u) => u.role === role)?.userId ?? null)
    }
  }, [users.data, sessions])

  return children
}

/** PhoneFrame and ConsoleLayout wrap their screens in this, so useSession() knows the surface. */
export function SurfaceProvider({ surface, children }: { surface: Surface; children: ReactNode }) {
  return <SurfaceContext value={surface}>{children}</SurfaceContext>
}
