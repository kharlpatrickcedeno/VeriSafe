// Owner: Luyao
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PhoneHeader } from '@/core/components/PhoneFrame'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { isEnabled } from '@/core/features'
import { useSession } from '@/core/session/useSession'
import { formatReportId, relativeTime } from '@/lib/format'
import { useInbox, useMarkAlertRead, useMarkNotificationRead } from './api'

export function InboxPage() {
  const { userId } = useSession()
  const inbox = useInbox()
  const markAlertRead = useMarkAlertRead()
  const markNotificationRead = useMarkNotificationRead()
  const navigate = useNavigate()

  async function handleOpen(item) {
      try {
        if (item.kind === 'ALERT') {
          if (!item.read) {
            await markAlertRead.mutateAsync(item.id)
          }
          navigate(`/app/alerts/${item.id}`)
          return
        }

        if (!item.read) {
          await markNotificationRead.mutateAsync(item.id)
        }
        if (isEnabled('reporting')) {
          navigate(`/app/reports/${item.reportId}`)
        } else {
          toast.success('Notification marked as read.')
        }
      } catch (error) {
        toast.error(error.message)
      }
    }

    return (
      <div className="flex flex-col pb-4">
        <PhoneHeader title="Inbox" />
        <div className="flex flex-col gap-3 p-4">
            { userId == null ? (
              <p className="text-sm text-muted-foreground">
                {isEnabled('account') ? (
                  <>
                    <Link to="/login" className="text-primary underline underline-offset-4">
                      Sign in
                    </Link>{' '}
                    as a campus user to view your inbox.
                  </>
                ) : (
                  'Select a campus user to view your inbox.'
                )}
              </p>
            ) : inbox.isPending ? (
              <p className="text-sm text-muted-foreground" role="status">
                Loading inbox…
              </p>
            ) : inbox.isError ? (
              <p className="text-sm text-destructive" role="alert">
                Couldn't load inbox: {inbox.error.message}
              </p>
            ) : inbox.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your inbox is empty.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {inbox.data.items.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => handleOpen(item)}
                      className="flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex min-w-0 items-start gap-2.5">
                        <span
                          aria-label={item.read ? undefined : 'Unread'}
                          className={
                            item.read
                              ? 'mt-1.5 size-2 shrink-0 rounded-full bg-transparent'
                              : 'mt-1.5 size-2 shrink-0 rounded-full bg-primary'
                          }
                        />
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="text-sm font-medium">{item.title}</span>
                          <span className="line-clamp-2 text-xs text-muted-foreground">{item.message}</span>
                          <span className="text-xs text-muted-foreground">
                            {relativeTime(item.createdAt)}
                            {item.kind === 'NOTIFICATION' ? ` · ${formatReportId(item.reportId)}` : ''}
                          </span>
                        </span>
                      </span>
                      {item.severity && <SeverityBadge level={item.severity} className="shrink-0" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>
    )
  }
