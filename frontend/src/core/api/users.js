// Owner: Common
import { useQuery } from '@tanstack/react-query'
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
