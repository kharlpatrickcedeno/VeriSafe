// Owner: Cedeño
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/core/api/client'

export function useQueue() {
  return useQuery({
    queryKey: ['review', 'queue'],
    queryFn: () => apiFetch('/api/review/queue'),
  })
}

export function useReviewReport(id) {
  return useQuery({
    queryKey: ['review', 'reports', id],
    queryFn: () => apiFetch(`/api/review/reports/${id}`),
  })
}

export function useMyAssignments() {
  return useQuery({
    queryKey: ['review', 'assignments'],
    queryFn: () => apiFetch('/api/review/assignments'),
  })
}

export function useConfirmReport(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiFetch(`/api/review/reports/${id}/confirm`, { method: 'POST', json: body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['review'] }),
  })
}

export function useDismissReport(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiFetch(`/api/review/reports/${id}/dismiss`, { method: 'POST', json: body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['review'] }),
  })
}

export function useUpdateAssignment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ assignmentId, status }) =>
      apiFetch(`/api/review/assignments/${assignmentId}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['review'] }),
  })
}
