// Owner: Common
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useUsers } from '@/core/api/users'
import { SURFACE_ROLE, type Surface } from '@/core/session/session'
import { useSession } from '@/core/session/useSession'
import { cn } from '@/lib/utils'

/** "Sign in as" picker: stand-in for login until the account feature lands. */
export function UserSwitcher({ surface, className }: { surface: Surface; className?: string }) {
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
