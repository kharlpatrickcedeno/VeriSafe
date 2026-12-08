// Owner: Common
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'
import { ApiRequestError, apiFetch } from '@/core/api/client'
import { useUsers } from '@/core/api/users'
import { isEnabled } from '@/core/features'
import {
  clearSessions,
  getSessions,
  setSessionUserId,
  subscribeSessions,
  SURFACE_ROLE,
  SURFACES,
  SurfaceContext,
} from './session'

/** Accounts on: follow the signed-in account. Accounts off: the "Sign in as" picker sets each surface's user. */
export function SessionProvider({ children }) {
  return isEnabled('account') ? (
    <AccountSession>{children}</AccountSession>
  ) : (
    <PickerSession>{children}</PickerSession>
  )
}

/** Mirrors the server-authenticated identity into the UI session store. */
function AccountSession({ children }) {
  const queryClient = useQueryClient()
  const authSession = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: () => apiFetch('/api/users/me', { surface: 'app' }),
    retry: false,
    staleTime: Infinity,
  })

  useEffect(() => {
    return subscribeSessions(() => {
      void queryClient.resetQueries({ predicate: (query) => query.queryKey[0] !== 'auth' })
    })
  }, [queryClient])

  useEffect(() => {
    const user = authSession.data
    if (user?.role === 'CAMPUS_USER') {
      setSessionUserId('app', user.userId)
      setSessionUserId('console', null)
    } else if (user?.role === 'SECURITY') {
      setSessionUserId('app', null)
      setSessionUserId('console', user.userId)
    } else if (user || (authSession.error instanceof ApiRequestError && authSession.error.status === 401)) {
      clearSessions()
    }
  }, [authSession.data, authSession.error])

  useEffect(() => {
    if (authSession.data) {
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === 'me' })
    }
  }, [authSession.data, queryClient])

  return children
}

/** Picks the user per surface, defaulting to the first seeded user of the right role. */
function PickerSession({ children }) {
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
export function SurfaceProvider({ surface, children }) {
  return <SurfaceContext value={surface}>{children}</SurfaceContext>
}
