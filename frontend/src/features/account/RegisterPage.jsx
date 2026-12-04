// Owner: Luyao
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSession } from '@/core/session/useSession'
import { AuthLayout, FormField, FormStatus } from './components'
import { useRegister } from './api'
import { acceptAuthenticatedUser } from './auth-session'

export function RegisterPage() {
  const navigate = useNavigate()
  const mutation = useRegister()
  const appSession = useSession('app')
  const consoleSession = useSession('console')
  const [formError, setFormError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    const form = event.currentTarget
    const password = form.password.value
    if (password !== form.confirmPassword.value) {
      setFormError('Passwords do not match.')
      return
    }

    try {
      const user = await mutation.mutateAsync({
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        password,
      })
      navigate(acceptAuthenticatedUser(user, { app: appSession, console: consoleSession }, 'CAMPUS_USER'))
    } catch (error) {
      setFormError(error.message)
    }
  }

  return (
    <AuthLayout title="Create an account" description="Register as a campus user to use VeriSafe.">
      <form className="grid gap-4" onSubmit={submit}>
        <FormField id="name" label="Full name" error={mutation.error?.fieldErrors?.name}>
          <Input id="name" name="name" autoComplete="name" maxLength={100} required />
        </FormField>
        <FormField id="email" label="Email" error={mutation.error?.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" maxLength={150} required />
        </FormField>
        <FormField id="password" label="Password" error={mutation.error?.fieldErrors?.password}>
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </FormField>
        <FormField id="confirmPassword" label="Confirm password">
          <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
        </FormField>
        <FormStatus>{formError || mutation.error?.message}</FormStatus>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        Already registered?{' '}
        <Link to="/login" className="text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
