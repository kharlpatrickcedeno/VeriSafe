import { Bell, ClipboardList, ListChecks } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { SIGNED_IN_OFFICER_ID } from '@/lib/seed'
import { findUser, useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/console/queue', label: 'Review Queue', icon: ListChecks },
  { to: '/console/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/console/alerts', label: 'Alerts', icon: Bell },
] as const

/**
 * Security personnel surface: desktop layout with a left sidebar.
 * Below the md breakpoint the sidebar becomes a top bar so the console still fits a phone.
 */
export function ConsoleLayout() {
  const officer = useStore((s) => findUser(s, SIGNED_IN_OFFICER_ID))

  return (
    <div className="flex h-dvh flex-col bg-background md:flex-row">
      <aside className="flex shrink-0 flex-col border-b bg-sidebar md:w-56 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 py-3 md:py-4">
          <Link to="/" className="text-sm font-semibold outline-none focus-visible:underline">
            VeriSafe Console
          </Link>
          <span className="truncate text-xs text-muted-foreground md:hidden">{officer?.name}</span>
        </div>
        <nav aria-label="Console" className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:flex-col md:pb-0">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                  isActive && 'bg-muted font-medium text-foreground',
                )
              }
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden border-t px-4 py-3 md:block">
          <p className="text-xs text-muted-foreground">Signed in as</p>
          <p className="text-sm font-medium">{officer?.name}</p>
        </div>
      </aside>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
