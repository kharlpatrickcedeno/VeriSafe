// Owner: Luyao
import { useInbox } from '../api'

export function InboxUnreadBadge() {
  const inbox = useInbox()
  const unreadCount = inbox.data?.unreadCount ?? 0

  if (unreadCount <= 0) {
    return null
  }

  return (
    <span
      aria-label={`${unreadCount} unread`}
      className="ml-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums"
    >
      {unreadCount}
    </span>
  )
}
