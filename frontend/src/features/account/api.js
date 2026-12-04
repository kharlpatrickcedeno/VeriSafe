// Owner: Luyao
import { useMutation } from '@tanstack/react-query'
import { apiFetch } from '@/core/api/client'

export function useLogin() {
  return useMutation({
    mutationFn: (credentials) =>
      apiFetch('/api/account/login', {
        method: 'POST',
        json: credentials,
        surface: 'public',
      }),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: (details) =>
      apiFetch('/api/account/register', {
        method: 'POST',
        json: details,
        surface: 'public',
      }),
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
