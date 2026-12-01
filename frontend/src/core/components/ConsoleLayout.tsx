// Owner: Common
import { Link, NavLink, Outlet } from 'react-router'
import { consoleNav } from '@/core/features'
import { SurfaceProvider } from '@/core/session/SessionProvider'
import { cn } from '@/lib/utils'
import { UserSwitcher } from './UserSwitcher'

/** Security personnel surface. Below the md breakpoint the sidebar becomes a top bar. */
export function ConsoleLayout() {
  return (
    <SurfaceProvider surface="console">
      <div className="flex h-dvh flex-col bg-background md:flex-row">
        <aside className="flex shrink-0 flex-col border-b bg-sidebar md:w-56 md:border-r md:border-b-0">
          <div className="flex items-center justify-between gap-2 px-4 py-3 md:py-4">
            <Link to="/" className="text-sm font-semibold outline-none focus-visible:underline">
              VeriSafe Console
            </Link>
            <UserSwitcher surface="console" className="min-w-0 md:hidden" />
          </div>
          {consoleNav.length > 0 && (
            <nav aria-label="Console" className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:flex-col md:pb-0">
              {consoleNav.map(({ to, label, icon: Icon }) => (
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
          )}
          <div className="mt-auto hidden border-t px-4 py-3 md:block">
            <p className="mb-1.5 text-xs text-muted-foreground">Signed in as</p>
            <UserSwitcher surface="console" className="w-full" />
          </div>
        </aside>
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </SurfaceProvider>
  )
}
