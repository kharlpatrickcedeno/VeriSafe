// Owner: Common
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { clearSessions } from '@/core/session/session'
import { useSession } from '@/core/session/useSession'
import { apiFetch } from './client'

export function useUsers(role) {
  return useQuery({
    queryKey: ['users', role ?? 'all'],
    queryFn: () => apiFetch(role ? `/api/users?role=${role}` : '/api/users'),
  })
}

/** The signed-in user of the current surface. */
export function useMe() {
  const { surface, userId } = useSession()
  return useQuery({
    queryKey: ['me', surface, userId],
    queryFn: () => apiFetch('/api/users/me', { surface }),
    enabled: userId != null,
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch('/api/account/logout', {
        method: 'POST',
        surface: 'app',
      }),
    onSuccess: () => {
      clearSessions()
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === 'me' })
      void queryClient.invalidateQueries({ queryKey: ['auth', 'session'] })
    },
  })
}
