// Owner: Common
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { ApiRequestError, apiFetch } from '@/core/api/client'
import {
  clearSessions,
  setSessionUserId,
  subscribeSessions,
  SurfaceContext,
} from './session'

/** Mirrors the server-authenticated identity into the UI session store. */
export function SessionProvider({ children }) {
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

/** PhoneFrame and ConsoleLayout wrap their screens in this, so useSession() knows the surface. */
export function SurfaceProvider({ surface, children }) {
  return <SurfaceContext value={surface}>{children}</SurfaceContext>
}
