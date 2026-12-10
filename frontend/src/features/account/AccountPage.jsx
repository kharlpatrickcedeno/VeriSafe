// Owner: Luyao
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLogout, useMe } from '@/core/api/users'
import { PhoneHeader } from '@/core/components/PhoneFrame'
import { useSession } from '@/core/session/useSession'
import { useChangePassword, useUpdateProfile } from './api'
import { FormField, FormStatus } from './components'

export function AccountPage() {
  const navigate = useNavigate()
  const session = useSession()
  const { userId } = session
  const user = useMe()
  const logout = useLogout()
  const updateProfile = useUpdateProfile()
  const changePassword = useChangePassword()
  const [passwordError, setPasswordError] = useState('')

  const header = session.surface === 'console'
    ? (
        <header className="border-b px-4 py-3 md:px-6">
          <h1 className="text-lg font-semibold">Account</h1>
        </header>
      )
    : <PhoneHeader title="Account" />

  if (userId == null) {
    return (
      <>
        {header}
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
        {header}
        <p className="p-4 text-sm text-muted-foreground" role="status">Loading account…</p>
      </>
    )
  }

  if (user.isError) {
    return (
      <>
        {header}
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

  function submitPassword(event) {
    event.preventDefault()
    setPasswordError('')
    const form = event.currentTarget
    if (form.newPassword.value !== form.confirmPassword.value) {
      setPasswordError('Passwords do not match.')
      return
    }
    changePassword.mutate(
      {
        currentPassword: form.currentPassword.value,
        newPassword: form.newPassword.value,
      },
      {
        onSuccess: () => form.reset(),
      },
    )
  }

  return (
    <>
      {header}
      <div className="grid gap-4 p-4 md:p-6">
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
        <form className="grid gap-4 border-t pt-4" onSubmit={submitPassword}>
          <div>
            <h2 className="text-sm font-semibold">Change password</h2>
            <p className="text-sm text-muted-foreground">Use your current password to choose a new one.</p>
          </div>
          <FormField id="currentPassword" label="Current password" error={changePassword.error?.fieldErrors?.currentPassword}>
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </FormField>
          <FormField id="newPassword" label="New password" error={changePassword.error?.fieldErrors?.newPassword}>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </FormField>
          <FormField id="confirmPassword" label="Confirm new password" error={passwordError}>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </FormField>
          <FormStatus>{changePassword.error?.message}</FormStatus>
          <Button type="submit" variant="outline" disabled={changePassword.isPending}>
            {changePassword.isPending ? 'Updating…' : 'Update password'}
          </Button>
        </form>
        <FormStatus>{logout.error?.message}</FormStatus>
        <Button
          type="button"
          variant="outline"
          disabled={logout.isPending}
          onClick={() => logout.mutate(undefined, {
            onSuccess: () => {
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
