// Owner: Hermosada
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/core/api/client'

export function useReportCategories() {
  return useQuery({
    queryKey: ['reporting', 'categories'],
    queryFn: () => apiFetch('/api/reports/categories'),
  })
}

export function useMyReports() {
  return useQuery({
    queryKey: ['reporting', 'reports'],
    queryFn: () => apiFetch('/api/reports'),
  })
}

export function useReport(id) {
  return useQuery({
    queryKey: ['reporting', 'reports', id],
    queryFn: () => apiFetch(`/api/reports/${id}`),
    enabled: Boolean(id),
  })
}

export function useSubmitReport() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ report, photos }) => {
      const body = new FormData()
      body.append('report', new Blob([JSON.stringify(report)], { type: 'application/json' }))
      photos.forEach((photo) => body.append('photos', photo))
      return apiFetch('/api/reports', { method: 'POST', body })
    },
    onSuccess: (report) => {
      queryClient.setQueryData(['reporting', 'reports', String(report.reportId)], report)
      queryClient.invalidateQueries({ queryKey: ['reporting', 'reports'] })
    },
  })
}
