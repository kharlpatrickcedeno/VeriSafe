// Owner: Common
import { Navigate } from 'react-router'
import { isEnabled } from '@/core/features'
import { useSession } from '@/core/session/useSession'

/** Accounts on: only the matching role may open /app or /console. Accounts off: no login, so let everyone in. */
export function RequireSurface({ surface, children }) {
  return isEnabled('account') ? <SurfaceGuard surface={surface}>{children}</SurfaceGuard> : children
}

function SurfaceGuard({ surface, children }) {
  const { userId } = useSession(surface)
  return userId != null ? children : <HomeRedirect />
}

/** Sends a security officer to /console, a campus user to /app, and anyone else to /login. */
export function HomeRedirect() {
  const appSession = useSession('app')
  const consoleSession = useSession('console')

  if (consoleSession.userId != null) return <Navigate to="/console" replace />
  if (appSession.userId != null) return <Navigate to="/app" replace />
  return <Navigate to="/login" replace />
}
