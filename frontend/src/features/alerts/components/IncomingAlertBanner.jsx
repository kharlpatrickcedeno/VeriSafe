// Owner: Luyao
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { cn } from '@/lib/utils'
import { useIncomingAlerts, useMarkAlertRead } from '../api'

const BORDER_STYLE = {
  ADVISORY: 'border-l-slate-600',
  WARNING: 'border-l-amber-500',
  CRITICAL: 'border-l-red-600',
}

export function IncomingAlertBanner() {
  const incoming = useIncomingAlerts()
  const markRead = useMarkAlertRead()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const alerts = incoming.data ?? []
  if (alerts.length === 0) {
    return null
  }

  const criticalAlert = alerts.find((alert) => alert.severity === 'CRITICAL')
  if (criticalAlert) {
    return (
      <Dialog open>
        <DialogContent
          showCloseButton={false}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <div className="flex items-center gap-2">
              <SeverityBadge level="CRITICAL" />
            </div>
            <DialogTitle>{criticalAlert.title}</DialogTitle>
            <DialogDescription>{criticalAlert.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              disabled={markRead.isPending}
              onClick={async () => {
                try {
                  await markRead.mutateAsync(criticalAlert.alertId)
                  navigate(`/app/alerts/${criticalAlert.alertId}`)
                } catch (error) {
                  toast.error(error.message)
                }
              }}
            >
              Acknowledge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  const topAlert = alerts[0]
  if (pathname === `/app/alerts/${topAlert.alertId}`) {
    return null
  }

  return (
    <div
      role="status"
      className={cn(
        'flex items-center justify-between gap-2 border-b border-l-4 bg-muted/40 px-3 py-2',
        BORDER_STYLE[topAlert.severity],
      )}
    >
      <p className="min-w-0 truncate text-xs font-medium">{topAlert.title}</p>
      <Button
        size="xs"
        variant="outline"
        disabled={markRead.isPending}
        onClick={async () => {
          try {
            await markRead.mutateAsync(topAlert.alertId)
            navigate(`/app/alerts/${topAlert.alertId}`)
          } catch (error) {
            toast.error(error.message)
          }
        }}
      >
        View
      </Button>
    </div>
  )
}
