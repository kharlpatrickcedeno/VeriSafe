// Owner: Common
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useLogout, useMe, useUsers } from '@/core/api/users'
import { isEnabled } from '@/core/features'
import { SURFACE_ROLE } from '@/core/session/session'
import { useSession } from '@/core/session/useSession'
import { cn } from '@/lib/utils'

/** Accounts on: the signed-in name and Sign out. Accounts off: the "Sign in as" picker. */
export function UserSwitcher(props) {
  return isEnabled('account') ? <AccountSwitcher {...props} /> : <SignInAsPicker {...props} />
}

/** Displays the server-authenticated account; identity changes require signing in again. */
function AccountSwitcher({ surface, className }) {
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

/** Picks the user for this surface from the seeded users of its role. */
function SignInAsPicker({ surface, className }) {
  const { userId, setUserId } = useSession(surface)
  const users = useUsers(SURFACE_ROLE[surface])

  return (
    <Select
      value={userId != null ? String(userId) : ''}
      onValueChange={(value) => setUserId(Number(value))}
      disabled={!users.data?.length}
    >
      <SelectTrigger size="sm" aria-label="Sign in as" className={cn('max-w-full', className)}>
        <SelectValue placeholder={users.isError ? 'Backend offline' : 'Sign in as…'} />
      </SelectTrigger>
      <SelectContent>
        {users.data?.map((user) => (
          <SelectItem key={user.userId} value={String(user.userId)}>
            {user.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
