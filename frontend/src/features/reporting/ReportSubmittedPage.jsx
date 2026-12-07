// Owner: Hermosada
import { Check } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/core/components/StatusBadge'
import { formatReportId } from '@/lib/format'
import { useReport } from './api'

const STATUS_MESSAGE = {
  UNVERIFIED: 'Security will review your report.',
  PENDING_REVIEW: 'Others reported something similar nearby, so it has been prioritized.',
  CONFIRMED: 'Your report has been confirmed by campus security.',
  DISMISSED: 'Your report has been reviewed and dismissed.',
}

export function ReportSubmittedPage() {
  const { id } = useParams()
  const { state } = useLocation()
  const reportQuery = useReport(id)
  const report = state?.report?.reportId === Number(id) ? state.report : reportQuery.data

  if (!report && reportQuery.isPending) {
    return <p className="p-4 text-sm text-muted-foreground" role="status">Loading your report…</p>
  }
  if (!report) {
    return <p className="p-4 text-sm text-destructive" role="alert">Couldn't load this report: {reportQuery.error?.message ?? 'Report not found.'}</p>
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 p-6 pt-10 text-center md:my-10 md:rounded-xl md:border md:bg-background md:p-8 md:shadow-sm">
      <div className="flex size-12 items-center justify-center rounded-full border" aria-hidden>
        <Check className="size-5" />
      </div>
      <h1 className="text-lg font-semibold">Report submitted</h1>
      <p className="text-sm text-muted-foreground">Your report ID is <span className="font-medium text-foreground">{report.displayId ?? formatReportId(report.reportId)}</span>.</p>
      <StatusBadge status={report.status} />
      <p className="max-w-sm text-sm text-muted-foreground">{STATUS_MESSAGE[report.status]}</p>
      <div className="mt-2 flex w-full flex-col gap-2">
        <Button asChild><Link to={`/app/reports/${report.reportId}`}>View report</Link></Button>
        <Button asChild variant="outline"><Link to="/app/reports">Done</Link></Button>
      </div>
    </div>
  )
}
