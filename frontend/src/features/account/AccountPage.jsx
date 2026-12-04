// Owner: Luyao
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMe } from '@/core/api/users'
import { PhoneHeader } from '@/core/components/PhoneFrame'
import { useSession } from '@/core/session/useSession'
import { useLogout, useUpdateProfile } from './api'
import { FormField, FormStatus } from './components'

export function AccountPage() {
  const navigate = useNavigate()
  const { userId } = useSession()
  const appSession = useSession('app')
  const consoleSession = useSession('console')
  const user = useMe()
  const logout = useLogout()
  const updateProfile = useUpdateProfile()

  if (userId == null) {
    return (
      <>
        <PhoneHeader title="Account" />
        <div className="grid gap-3 p-4">
          <p className="text-sm text-muted-foreground">Sign in to view your account.</p>
          <Button asChild>
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </>
    )
  }

  if (user.isPending) {
    return (
      <>
        <PhoneHeader title="Account" />
        <p className="p-4 text-sm text-muted-foreground" role="status">Loading account…</p>
      </>
    )
  }

  if (user.isError) {
    return (
      <>
        <PhoneHeader title="Account" />
        <p className="p-4 text-sm text-destructive" role="alert">{user.error.message}</p>
      </>
    )
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    updateProfile.mutate({
      name: form.name.value.trim(),
      email: form.email.value.trim(),
    })
  }

  return (
    <>
      <PhoneHeader title="Account" />
      <div className="grid gap-4 p-4">
        <p className="text-sm text-muted-foreground">Update the name and email on your account.</p>
        <form className="grid gap-4" key={user.data.userId} onSubmit={submit}>
          <FormField id="name" label="Full name" error={updateProfile.error?.fieldErrors?.name}>
            <Input id="name" name="name" autoComplete="name" defaultValue={user.data.name} maxLength={100} required />
          </FormField>
          <FormField id="email" label="Email" error={updateProfile.error?.fieldErrors?.email}>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={user.data.email}
              maxLength={150}
              required
            />
          </FormField>
          <FormStatus>{updateProfile.error?.message}</FormStatus>
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
        <FormStatus>{logout.error?.message}</FormStatus>
        <Button
          type="button"
          variant="outline"
          disabled={logout.isPending}
          onClick={() => logout.mutate(undefined, {
            onSuccess: () => {
              appSession.setUserId(null)
              consoleSession.setUserId(null)
              navigate('/login')
            },
          })}
        >
          {logout.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
        <p className="text-sm text-muted-foreground">Signed in as {user.data.role}.</p>
      </div>
    </>
  )
}
