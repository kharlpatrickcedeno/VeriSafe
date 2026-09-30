import { Link, useParams } from 'react-router'
import { PhoneHeader } from '@/components/PhoneFrame'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatReportId } from '@/lib/format'
import { findReport, useStore } from '@/lib/store'

const EXPLANATION: Partial<Record<string, string>> = {
  Unverified: 'Security will review your report.',
  'Pending Review': "Others reported something similar nearby, so it's been prioritized.",
}

export function Submitted() {
  const id = Number(useParams().id)
  const report = useStore((s) => findReport(s, id))

  if (!report) {
    return (
      <>
        <PhoneHeader title="Report submitted" />
        <p className="p-4 text-sm text-muted-foreground">This report doesn't exist.</p>
      </>
    )
  }

  return (
    <>
      <PhoneHeader title="Report submitted" />
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2 rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Report ID</p>
          <p className="font-mono text-xl font-semibold">{formatReportId(report.report_id)}</p>
          <StatusBadge status={report.status} />
          {EXPLANATION[report.status] && <p className="text-sm">{EXPLANATION[report.status]}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Button asChild size="lg">
            <Link to={`/app/reports/${report.report_id}`}>View report</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/app/reports">Done</Link>
          </Button>
        </div>
      </div>
    </>
  )
}
