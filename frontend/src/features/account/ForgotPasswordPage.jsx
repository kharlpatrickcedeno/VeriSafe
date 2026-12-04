// Owner: Luyao
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthLayout, FormField, FormStatus } from './components'
import { useRequestPasswordReset } from './api'

export function ForgotPasswordPage() {
  const mutation = useRequestPasswordReset()
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    setSubmitted(false)
    try {
      await mutation.mutateAsync({ email: event.currentTarget.email.value.trim() })
      setSubmitted(true)
    } catch (error) {
      setFormError(error.message)
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      description="Enter your email and, if it is associated with an account, reset instructions will be sent."
    >
      <form className="grid gap-4" onSubmit={submit}>
        <FormField id="email" label="Email" error={mutation.error?.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </FormField>
        <FormStatus>{formError || mutation.error?.message}</FormStatus>
        {submitted && (
          <p className="text-sm text-emerald-700" role="status">
            If an account exists for that email, reset instructions will be sent.
          </p>
        )}
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Requesting…' : 'Send reset instructions'}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        <Link to="/login" className="text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
