// Owner: Luyao
import { Link } from 'react-router'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

export function AuthLayout({ title, description, children }) {
  return (
    <main className="min-h-dvh bg-muted/30 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="text-sm font-semibold text-foreground outline-none focus-visible:underline">
          VeriSafe
        </Link>
        <Card className="mt-5">
          <CardHeader>
            <h1 className="font-heading text-base leading-normal font-medium">{title}</h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </main>
  )
}

export function FormField({ id, label, error, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormStatus({ children }) {
  if (!children) return null
  return (
    <p className="text-sm text-destructive" role="alert">
      {children}
    </p>
  )
}
