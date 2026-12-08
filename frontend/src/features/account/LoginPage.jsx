// Owner: Luyao
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSession } from '@/core/session/useSession'
import { AuthLayout, FormField, FormStatus } from './components'
import { useLogin } from './api'
import { acceptAuthenticatedUser } from './auth-session'

export function LoginPage() {
  const navigate = useNavigate()
  const mutation = useLogin()
  const appSession = useSession('app')
  const consoleSession = useSession('console')
  const [formError, setFormError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    try {
      const user = await mutation.mutateAsync({
        email: event.currentTarget.email.value.trim(),
        password: event.currentTarget.password.value,
      })
      navigate(acceptAuthenticatedUser(user, { app: appSession, console: consoleSession }))
    } catch (error) {
      setFormError(error.message)
    }
  }

  return (
    <AuthLayout title="Sign in" description="Sign in to your VeriSafe account.">
      <form className="grid gap-4" onSubmit={submit}>
        <FormField id="email" label="Email" error={mutation.error?.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </FormField>
        <FormField id="password" label="Password" error={mutation.error?.fieldErrors?.password}>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </FormField>
        <FormStatus>{formError}</FormStatus>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
        <Link to="/forgot-password" className="text-primary underline-offset-4 hover:underline">
          Forgot password?
        </Link>
        <Link to="/register" className="text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Demo accounts: any seeded email, password verisafe123 (security: ramon.villanueva@cit.edu,
        liza.ocampo@cit.edu, dennis.abella@cit.edu).
      </p>
    </AuthLayout>
  )
}
