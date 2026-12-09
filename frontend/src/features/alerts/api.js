// Owner: Luyao
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/core/api/client'
import { useSession } from '@/core/session/useSession'

export function useAlertsOverview() {
  return useQuery({
    queryKey: ['alerts', 'overview'],
    queryFn: () => apiFetch('/api/alerts'),
  })
}

export function useAlertDraft(reportId) {
  return useQuery({
    queryKey: ['alerts', 'draft', reportId],
    queryFn: () => apiFetch(`/api/alerts/draft?reportId=${encodeURIComponent(reportId)}`),
    enabled: Boolean(reportId),
  })
}

export function useRecipientPreview(reportId, radiusMeters) {
  return useQuery({
    queryKey: ['alerts', 'preview', reportId, radiusMeters],
    queryFn: () =>
      apiFetch(
        `/api/alerts/recipients/preview?reportId=${encodeURIComponent(reportId)}&radiusMeters=${encodeURIComponent(radiusMeters)}`,
      ),
    enabled: Boolean(reportId) && radiusMeters >= 50,
  })
}

export function useDispatchAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiFetch('/api/alerts', { method: 'POST', json: body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useIncidentMap() {
  return useQuery({
    queryKey: ['alerts', 'map'],
    queryFn: () => apiFetch('/api/alerts/map'),
  })
}

export function useIncomingAlerts() {
  const { userId } = useSession()
  return useQuery({
    queryKey: ['alerts', 'incoming', userId],
    queryFn: () => apiFetch('/api/alerts/incoming', { surface: 'app' }),
    enabled: userId != null,
  })
}

export function useAlertDetail(alertId) {
  const { userId } = useSession()
  return useQuery({
    queryKey: ['alerts', 'detail', alertId, userId],
    queryFn: () => apiFetch(`/api/alerts/${encodeURIComponent(alertId)}`),
    enabled: Boolean(alertId),
  })
}

export function useMarkAlertRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (alertId) =>
      apiFetch(`/api/alerts/${encodeURIComponent(alertId)}/read`, { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useInbox() {
  const { userId } = useSession()
  return useQuery({
    queryKey: ['notifications', 'inbox', userId],
    queryFn: () => apiFetch('/api/notifications', { surface: 'app' }),
    enabled: userId != null,
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (notificationId) =>
      apiFetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: 'POST',
        surface: 'app',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
