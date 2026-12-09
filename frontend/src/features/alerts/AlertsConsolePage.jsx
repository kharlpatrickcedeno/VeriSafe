// Owner: Luyao
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { formatAlertId, formatReportId, relativeTime, weightToLevel } from '@/lib/format'
import { useAlertsOverview } from './api'

export function AlertsConsolePage() {
  const overview = useAlertsOverview()

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <h1 className="text-lg font-semibold">Alerts</h1>
      {overview.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading alerts…
        </p>
      ) : overview.isError ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn't load alerts: {overview.error.message}
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">Confirmed incidents without an alert</h2>
            {overview.data.unalertedReports.length === 0 ? (
              <p className="text-sm text-muted-foreground">All confirmed incidents have alerts.</p>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="hidden md:table-cell">Description</TableHead>
                      <TableHead className="hidden sm:table-cell">Reported</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overview.data.unalertedReports.map((report) => (
                      <TableRow key={report.reportId}>
                        <TableCell className="font-medium tabular-nums">
                          {formatReportId(report.reportId)}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{report.category}</span>
                            <SeverityBadge level={weightToLevel(report.severityWeight)} />
                          </div>
                        </TableCell>
                        <TableCell className="hidden max-w-md truncate text-muted-foreground md:table-cell">
                          {report.description}
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {relativeTime(report.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm">
                            <Link to={`/console/alerts/new?report=${report.reportId}`}>Create alert</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">Sent alerts</h2>
            {overview.data.sentAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No alerts have been sent yet.</p>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead className="hidden sm:table-cell">Sent</TableHead>
                      <TableHead className="text-right">Delivered</TableHead>
                      <TableHead className="text-right">Failed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overview.data.sentAlerts.map((alert) => (
                      <TableRow key={alert.alertId}>
                        <TableCell className="font-medium tabular-nums">
                          {formatAlertId(alert.alertId)}
                        </TableCell>
                        <TableCell className="whitespace-normal font-medium">{alert.title}</TableCell>
                        <TableCell>
                          <SeverityBadge level={alert.severity} />
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {relativeTime(alert.createdAt)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{alert.deliveredCount}</TableCell>
                        <TableCell className="text-right tabular-nums">{alert.failedCount}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
