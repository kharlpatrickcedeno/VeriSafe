import { useLocation, useNavigate } from 'react-router'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SEVERITY_HEX } from '@/lib/format'
import { DEMO_USER_ID } from '@/lib/seed'
import { useStore } from '@/lib/store'

/**
 * Simulated push. Shows the newest unread alert for the demo user at the top of every /app
 * screen. Critical alerts use a dialog that must be acknowledged instead.
 * Opening the alert marks the AlertRecipient row as Read.
 */
export function IncomingAlert() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const alerts = useStore((s) => s.alerts)
  const recipients = useStore((s) => s.alert_recipients)
  const markAlertRead = useStore((s) => s.markAlertRead)

  const unreadIds = new Set(
    recipients
      .filter((r) => r.user_id === DEMO_USER_ID && r.delivery_status === 'Delivered')
      .map((r) => r.alert_id),
  )
  const alert = alerts
    .filter((a) => unreadIds.has(a.alert_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]

  // The alert detail screen marks it read itself.
  if (!alert || pathname === `/app/alerts/${alert.alert_id}`) return null

  const open = () => {
    markAlertRead(alert.alert_id, DEMO_USER_ID)
    navigate(`/app/alerts/${alert.alert_id}`)
  }

  if (alert.severity === 'Critical') {
    return (
      <Dialog open>
        <DialogContent
          showCloseButton={false}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className="max-w-[360px]"
        >
          <DialogHeader>
            <SeverityBadge level="Critical" />
            <DialogTitle>{alert.title}</DialogTitle>
            <DialogDescription className="text-foreground">{alert.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button className="w-full" onClick={open}>
              Acknowledge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <div
      role="alert"
      className="flex items-center gap-3 border-b border-l-4 bg-background px-4 py-3"
      style={{ borderLeftColor: SEVERITY_HEX[alert.severity] }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <SeverityBadge level={alert.severity} />
        <p className="truncate text-sm font-medium">{alert.title}</p>
      </div>
      <Button size="sm" variant="outline" onClick={open}>
        View
      </Button>
    </div>
  )
}
