import { format } from 'date-fns'
import { Link } from 'react-router'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatAlertId, formatReportId, relativeTime } from '@/lib/format'
import { findCategory, latestReview, useStore } from '@/lib/store'

export function AlertsPage() {
  const state = useStore()

  const alertedReportIds = new Set(state.alerts.map((a) => a.report_id))
  const withoutAlert = state.reports
    .filter((r) => r.status === 'Confirmed' && !alertedReportIds.has(r.report_id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))

  const sent = [...state.alerts].sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <div className="flex flex-col gap-8 p-4 md:p-6">
      <h1 className="text-xl font-semibold">Alerts</h1>

      <section aria-labelledby="pending-heading" className="flex flex-col gap-3">
        <h2 id="pending-heading" className="font-medium">
          Confirmed incidents without an alert
        </h2>
        {withoutAlert.length === 0 ? (
          <p className="text-sm text-muted-foreground">Every confirmed incident has an alert.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {withoutAlert.map((r) => {
              const priority = latestReview(state, r.report_id)?.priority_level
              return (
                <li key={r.report_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="font-mono text-sm">{formatReportId(r.report_id)}</span>
                  <span className="text-sm font-medium">{findCategory(state, r.category_id)?.name}</span>
                  {priority && <SeverityBadge level={priority} />}
                  <span className="text-sm text-muted-foreground">Confirmed {relativeTime(r.updated_at)}</span>
                  <Button asChild size="sm" className="ml-auto">
                    <Link to={`/console/alerts/new?report=${r.report_id}`}>Create alert</Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="sent-heading" className="flex flex-col gap-3">
        <h2 id="sent-heading" className="font-medium">
          Sent alerts
        </h2>
        {sent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No alerts sent yet.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead className="text-right">Delivered</TableHead>
                  <TableHead className="text-right">Failed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sent.map((a) => {
                  const recipients = state.alert_recipients.filter((r) => r.alert_id === a.alert_id)
                  const failed = recipients.filter((r) => r.delivery_status === 'Failed').length
                  return (
                    <TableRow key={a.alert_id}>
                      <TableCell className="font-mono">{formatAlertId(a.alert_id)}</TableCell>
                      <TableCell>{a.title}</TableCell>
                      <TableCell>
                        <SeverityBadge level={a.severity} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(a.created_at), 'MMM d, h:mm a')}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{recipients.length - failed}</TableCell>
                      <TableCell className="text-right tabular-nums">{failed}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  )
}
