import { FilePlus2, Inbox, List, Map } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { DEMO_USER_ID } from '@/lib/seed'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/app/report', label: 'Report', icon: FilePlus2 },
  { to: '/app/reports', label: 'My Reports', icon: List },
  { to: '/app/map', label: 'Map', icon: Map },
  { to: '/app/inbox', label: 'Inbox', icon: Inbox },
] as const

/**
 * Campus user surface: a 420px phone column, centered on desktop and full width on phones.
 * `banner` renders at the top of every screen (used for incoming alerts).
 */
export function PhoneFrame({ banner }: { banner?: ReactNode }) {
  const notifications = useStore((s) => s.notifications)
  const recipients = useStore((s) => s.alert_recipients)
  const unread =
    notifications.filter((n) => n.user_id === DEMO_USER_ID && !n.is_read).length +
    recipients.filter((r) => r.user_id === DEMO_USER_ID && r.delivery_status === 'Delivered').length

  return (
    <div className="min-h-dvh bg-muted">
      <div className="mx-auto flex h-dvh max-w-[420px] flex-col bg-background min-[421px]:border-x">
        {banner}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
        <nav aria-label="App" className="grid grid-cols-4 border-t bg-background">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground outline-none focus-visible:bg-muted',
                  isActive && 'font-medium text-primary',
                )
              }
            >
              <Icon aria-hidden className="size-5" />
              <span>
                {label}
                {to === '/app/inbox' && unread > 0 && (
                  <span className="ml-1 rounded-full bg-primary px-1.5 py-px text-[10px] font-medium text-primary-foreground">
                    {unread}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

/** Screen title bar inside the phone frame, with an optional back link. */
export function PhoneHeader({ title, back }: { title: string; back?: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex h-12 items-center gap-2 border-b bg-background px-4">
      {back}
      <h1 className="text-base font-semibold">{title}</h1>
    </header>
  )
}
