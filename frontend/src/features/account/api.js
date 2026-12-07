// Owner: Luyao
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/core/api/client'

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credentials) =>
      apiFetch('/api/account/login', {
        method: 'POST',
        json: credentials,
        surface: 'public',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'session'] })
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details) =>
      apiFetch('/api/account/register', {
        method: 'POST',
        json: details,
        surface: 'public',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'session'] })
    },
  })
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (details) =>
      apiFetch('/api/account/forgot-password', {
        method: 'POST',
        json: details,
        surface: 'public',
      }),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (details) =>
      apiFetch('/api/account/reset-password', {
        method: 'POST',
        json: details,
        surface: 'public',
      }),
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (profile) =>
      apiFetch('/api/account/me', {
        method: 'PATCH',
        json: profile,
        surface: 'app',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['me', 'app'] })
      toast.success('Account changes saved.')
    },
  })
}
