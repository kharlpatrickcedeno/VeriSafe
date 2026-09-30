import { useNavigate } from 'react-router'
import { PhoneHeader } from '@/components/PhoneFrame'
import { SeverityBadge } from '@/components/SeverityBadge'
import { formatReportId, relativeTime } from '@/lib/format'
import { DEMO_USER_ID } from '@/lib/seed'
import { useStore } from '@/lib/store'
import type { AlertSeverity } from '@/lib/types'
import { cn } from '@/lib/utils'

interface InboxItem {
  key: string
  time: string
  unread: boolean
  title: string
  body: string
  severity?: AlertSeverity
  open: () => void
}

export function Inbox() {
  const navigate = useNavigate()
  const state = useStore()

  const notifications: InboxItem[] = state.notifications
    .filter((n) => n.user_id === DEMO_USER_ID)
    .map((n) => ({
      key: `n-${n.notification_id}`,
      time: n.created_at,
      unread: !n.is_read,
      title: `${formatReportId(n.report_id)} ${n.type === 'report_confirmed' ? 'confirmed' : 'dismissed'}`,
      body: n.message,
      open: () => {
        state.markNotificationRead(n.notification_id)
        navigate(`/app/reports/${n.report_id}`)
      },
    }))

  const alerts: InboxItem[] = state.alert_recipients
    .filter((r) => r.user_id === DEMO_USER_ID && r.delivery_status !== 'Failed')
    .flatMap((r) => {
      const alert = state.alerts.find((a) => a.alert_id === r.alert_id)
      if (!alert) return []
      return [
        {
          key: `a-${r.recipient_id}`,
          time: alert.created_at,
          unread: r.delivery_status === 'Delivered',
          title: alert.title,
          body: alert.message,
          severity: alert.severity,
          open: () => {
            state.markAlertRead(alert.alert_id, DEMO_USER_ID)
            navigate(`/app/alerts/${alert.alert_id}`)
          },
        },
      ]
    })

  const items = [...notifications, ...alerts].sort((a, b) => b.time.localeCompare(a.time))

  return (
    <>
      <PhoneHeader title="Inbox" />
      {items.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No notifications yet.</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={item.open}
                className="flex w-full gap-3 px-4 py-3 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted"
              >
                <span
                  className={cn('mt-1.5 size-2 shrink-0 rounded-full', item.unread ? 'bg-primary' : 'bg-transparent')}
                >
                  {item.unread && <span className="sr-only">Unread</span>}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    {item.severity && <SeverityBadge level={item.severity} />}
                    <span className={cn('text-sm', item.unread && 'font-semibold')}>{item.title}</span>
                  </span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{item.body}</span>
                  <span className="text-xs text-muted-foreground">{relativeTime(item.time)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
