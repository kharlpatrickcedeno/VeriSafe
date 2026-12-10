// Owner: Luyao
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthLayout, FormField, FormStatus } from './components'
import { useRequestPasswordReset, useResetPassword } from './api'

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')
  const requestMutation = useRequestPasswordReset()
  const resetMutation = useResetPassword()
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')

  async function requestReset(event) {
    event.preventDefault()
    setFormError('')
    setSubmitted(false)
    try {
      await requestMutation.mutateAsync({ email: event.currentTarget.email.value.trim() })
      setSubmitted(true)
    } catch (error) {
      setFormError(error.message)
    }
  }

  async function resetPassword(event) {
    event.preventDefault()
    setFormError('')
    const form = event.currentTarget
    const password = form.password.value
    if (password !== form.confirmPassword.value) {
      setFormError('Passwords do not match.')
      return
    }

    try {
      await resetMutation.mutateAsync({ token, password })
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError(error.message)
    }
  }

  return (
    <AuthLayout
      title={token ? 'Reset password' : 'Forgot password'}
      description={token
        ? 'Choose a new password for your VeriSafe account.'
        : 'Enter your email and, if it is associated with an account, reset instructions will be sent.'}
    >
      {token ? (
        <form className="grid gap-4" onSubmit={resetPassword}>
          <FormField id="password" label="New password" error={resetMutation.error?.fieldErrors?.password}>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </FormField>
          <FormField id="confirmPassword" label="Confirm password">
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
          <FormStatus>{formError || resetMutation.error?.message}</FormStatus>
          <Button type="submit" disabled={resetMutation.isPending}>
            {resetMutation.isPending ? 'Updating…' : 'Reset password'}
          </Button>
        </form>
      ) : (
        <form className="grid gap-4" onSubmit={requestReset}>
          <FormField id="email" label="Email" error={requestMutation.error?.fieldErrors?.email}>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </FormField>
          <FormStatus>{formError || requestMutation.error?.message}</FormStatus>
          {submitted && (
            <p className="text-sm text-emerald-700" role="status">
              If an account exists for that email, reset instructions will be sent.
            </p>
          )}
          <Button type="submit" disabled={requestMutation.isPending}>
            {requestMutation.isPending ? 'Requesting…' : 'Send reset instructions'}
          </Button>
        </form>
      )}
      <p className="mt-4 text-sm">
        <Link to="/login" className="text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
