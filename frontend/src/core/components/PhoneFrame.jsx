// Owner: Common
import { NavLink, Outlet, useLocation } from 'react-router'
import { phoneBanners, phoneTabs } from '@/core/features'
import { SurfaceProvider } from '@/core/session/SessionProvider'
import { cn } from '@/lib/utils'
import { UserSwitcher } from './UserSwitcher'

/** Campus user surface: a 420px phone column, centered on desktop and full width on phones. */
export function PhoneFrame() {
  const { pathname } = useLocation()
  const isReportingPage =
    pathname === '/app/report' ||
    pathname.startsWith('/app/report/submitted/') ||
    pathname === '/app/reports' ||
    pathname.startsWith('/app/reports/')

  return (
    <SurfaceProvider surface="app">
      <div className="min-h-dvh bg-muted">
        <div
          className={cn(
            'mx-auto flex h-dvh max-w-105 flex-col bg-background min-[421px]:border-x',
            isReportingPage && 'md:min-h-dvh md:h-auto md:max-w-none md:border-0 md:bg-muted',
          )}
        >
          <div className={cn('flex items-center justify-between gap-3 border-b px-4 py-1.5', isReportingPage && 'md:px-8 md:py-3')}>
            <div className={cn('flex w-full items-center justify-between gap-3', isReportingPage && 'md:mx-auto md:max-w-7xl')}>
              <span className="text-xs font-semibold">VeriSafe</span>
              {isReportingPage && phoneTabs.length > 0 && (
                <nav aria-label="App" className="hidden items-center gap-1 md:flex">
                  {phoneTabs.map(({ to, label, icon: Icon, badge: Badge }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                          isActive && 'bg-muted font-medium text-foreground',
                        )
                      }
                    >
                      <Icon aria-hidden className="size-4" />
                      <span>
                        {label}
                        {Badge && <Badge />}
                      </span>
                    </NavLink>
                  ))}
                </nav>
              )}
              <UserSwitcher surface="app" className="min-w-0" />
            </div>
          </div>
          {phoneBanners.map((Banner, i) => (
            <Banner key={i} />
          ))}
          <main className={cn(
            'flex-1 overflow-y-auto',
            isReportingPage && 'min-h-0 overscroll-y-contain md:overflow-visible md:overscroll-auto',
          )}>
            <Outlet />
          </main>
          {phoneTabs.length > 0 && (
            <nav aria-label="App" className={cn('flex border-t bg-background', isReportingPage && 'md:hidden')}>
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
export function PhoneHeader({ title, back }) {
  return (
    <header className="sticky top-0 z-10 flex h-12 items-center gap-2 border-b bg-background px-4">
      {back}
      <h1 className="text-base font-semibold">{title}</h1>
    </header>
  )
}
