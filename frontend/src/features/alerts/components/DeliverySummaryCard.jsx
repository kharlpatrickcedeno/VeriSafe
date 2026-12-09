// Owner: Luyao
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { formatAlertId } from '@/lib/format'

export function DeliverySummaryCard({ result }) {
  return (
    <Card className="max-w-xl">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{result.title}</CardTitle>
          <SeverityBadge level={result.severity} />
        </div>
        <CardDescription>
          {formatAlertId(result.alertId)} · Radius {result.radiusMeters} m
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <dl className="grid grid-cols-3 gap-3 rounded-lg border p-3 text-center">
          <div>
            <dt className="text-xs text-muted-foreground">Recipients</dt>
            <dd className="text-lg font-semibold tabular-nums">{result.recipientCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Delivered</dt>
            <dd className="text-lg font-semibold tabular-nums">{result.deliveredCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Failed</dt>
            <dd className="text-lg font-semibold tabular-nums">{result.failedCount}</dd>
          </div>
        </dl>
        {result.failedUsers.length > 0 && (
          <div className="grid gap-1 text-sm">
            <p className="font-medium">Failed deliveries (missing device token)</p>
            <ul className="list-disc pl-5 text-muted-foreground">
              {result.failedUsers.map((user) => (
                <li key={user.userId}>{user.name}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button asChild>
          <Link to="/console/alerts">Back to alerts</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
