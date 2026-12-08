// Owner: Common
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useUsers } from '@/core/api/users'
import { UserSwitcher } from '@/core/components/UserSwitcher'
import { features, isEnabled } from '@/core/features'

export function IndexPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">VeriSafe</h1>
      <p className="mt-1 text-sm text-muted-foreground">Campus Safety Reporting &amp; Verification System</p>

      {isEnabled('account') ? <AccountLinks /> : <SignInAsPickers />}

      <div className="mt-8 flex flex-col gap-4">
        {features.length === 0 && <p className="text-sm text-muted-foreground">No features enabled.</p>}
        {features.map((feature) => {
          const screens = feature.routes.filter((route) => route.label)
          return (
            <section key={feature.id} className="rounded-lg border p-5">
              <h2 className="font-semibold">{feature.name}</h2>
              <p className="text-sm text-muted-foreground">Owner: {feature.owner}</p>
              {screens.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No screens yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-1 text-sm">
                  {screens.map((screen) => (
                    <li key={screen.path}>
                      <Link to={screen.path} className="text-primary underline-offset-4 hover:underline">
                        {screen.label}
                      </Link>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{screen.path}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function AccountLinks() {
  return (
    <>
      <p className="mt-4 text-sm text-muted-foreground">
        Sign in with an account to continue, or register as a campus user.
      </p>
      <div className="mt-4 flex gap-2">
        <Button asChild><Link to="/login">Sign in</Link></Button>
        <Button asChild variant="outline"><Link to="/register">Register</Link></Button>
      </div>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <Button asChild variant="outline"><Link to="/app">Open campus app</Link></Button>
        <Button asChild variant="outline"><Link to="/console">Open security console</Link></Button>
      </div>
    </>
  )
}

function SignInAsPickers() {
  const users = useUsers()

  return (
    <>
      <p className="mt-4 text-sm" role="status">
        Backend:{' '}
        {users.isPending ? (
          <span className="text-muted-foreground">checking…</span>
        ) : users.isError ? (
          <span className="font-medium text-destructive">{users.error.message}</span>
        ) : (
          <span className="font-medium text-emerald-700">reachable, {users.data.length} users</span>
        )}
      </p>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">
            Phone app <Link to="/app" className="font-mono text-xs font-normal text-primary">/app</Link>
          </span>
          <UserSwitcher surface="app" className="w-full" />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">
            Console <Link to="/console" className="font-mono text-xs font-normal text-primary">/console</Link>
          </span>
          <UserSwitcher surface="console" className="w-full" />
        </div>
      </section>
    </>
  )
}
