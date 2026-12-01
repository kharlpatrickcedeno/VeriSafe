// Owner: Common
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { phoneBanners, phoneTabs } from '@/core/features'
import { SurfaceProvider } from '@/core/session/SessionProvider'
import { cn } from '@/lib/utils'
import { UserSwitcher } from './UserSwitcher'

/** Campus user surface: a 420px phone column, centered on desktop and full width on phones. */
export function PhoneFrame() {
  return (
    <SurfaceProvider surface="app">
      <div className="min-h-dvh bg-muted">
        <div className="mx-auto flex h-dvh max-w-105 flex-col bg-background min-[421px]:border-x">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-1.5">
            <span className="text-xs font-semibold">VeriSafe</span>
            <UserSwitcher surface="app" className="min-w-0" />
          </div>
          {phoneBanners.map((Banner, i) => (
            <Banner key={i} />
          ))}
          <main className="flex-1 overflow-y-auto">
            <Outlet />
          </main>
          {phoneTabs.length > 0 && (
            <nav aria-label="App" className="flex border-t bg-background">
              {phoneTabs.map(({ to, label, icon: Icon, badge: Badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'relative flex flex-1 flex-col items-center gap-1 py-2 text-xs text-muted-foreground outline-none focus-visible:bg-muted',
                      isActive && 'font-medium text-primary',
                    )
                  }
                >
                  <Icon aria-hidden className="size-5" />
                  <span>
                    {label}
                    {Badge && <Badge />}
                  </span>
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </div>
    </SurfaceProvider>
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
