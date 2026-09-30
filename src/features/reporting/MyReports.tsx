import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { PhoneHeader } from '@/components/PhoneFrame'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatReportId, relativeTime } from '@/lib/format'
import { DEMO_USER_ID } from '@/lib/seed'
import { findCategory, useStore } from '@/lib/store'

export function MyReports() {
  const state = useStore()
  const reports = state.reports
    .filter((r) => r.user_id === DEMO_USER_ID)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <>
      <PhoneHeader title="My Reports" />
      {reports.length === 0 ? (
        <div className="flex flex-col items-start gap-3 p-4">
          <p className="text-sm text-muted-foreground">You haven't submitted any reports.</p>
          <Button asChild variant="outline">
            <Link to="/app/report">New report</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y">
          {reports.map((r) => (
            <li key={r.report_id}>
              <Link
                to={`/app/reports/${r.report_id}`}
                className="flex items-center gap-3 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-medium">{findCategory(state, r.category_id)?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatReportId(r.report_id)} · {relativeTime(r.created_at)}
                  </p>
                </div>
                <StatusBadge status={r.status} />
                <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
