// Owner: Common
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { useLogout, useMe } from '@/core/api/users'
import { SURFACE_ROLE } from '@/core/session/session'
import { useSession } from '@/core/session/useSession'
import { cn } from '@/lib/utils'

/** Displays the server-authenticated account; identity changes require signing in again. */
export function UserSwitcher({ surface, className }) {
  const navigate = useNavigate()
  const { userId } = useSession(surface)
  const user = useMe()
  const logout = useLogout()

  if (userId == null) {
    return (
      <Button asChild size="sm" variant="outline" className={cn('max-w-full', className)}>
        <Link to="/login">Sign in</Link>
      </Button>
    )
  }

  if (user.isPending) {
    return <span className={cn('text-xs text-muted-foreground', className)}>Checking session…</span>
  }

  if (user.isError) {
    return (
      <Button asChild size="sm" variant="outline" className={cn('max-w-full', className)}>
        <Link to="/login">Session expired — sign in</Link>
      </Button>
    )
  }

  if (user.data.role !== SURFACE_ROLE[surface]) {
    return (
      <Button asChild size="sm" variant="outline" className={cn('max-w-full', className)}>
        <Link to="/login">Sign in to this surface</Link>
      </Button>
    )
  }

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      <span className="truncate text-xs text-muted-foreground" title={user.data.name}>
        {user.data.name}
      </span>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={logout.isPending}
        onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/login') })}
      >
        {logout.isPending ? 'Signing out…' : 'Sign out'}
      </Button>
    </div>
  )
}
