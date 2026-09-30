import { useState } from 'react'
import { useNavigate } from 'react-router'
import { SeverityBadge } from '@/components/SeverityBadge'
import { StatusBadge } from '@/components/StatusBadge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ANONYMOUS_REPORTER, formatReportId, relativeTime, weightToLevel } from '@/lib/format'
import { getCorroborations } from '@/lib/logic'
import { findCategory, findUser, useStore } from '@/lib/store'
import type { IncidentReport } from '@/lib/types'

type Filter = 'all' | 'Pending Review' | 'Unverified'

export function Queue() {
  const navigate = useNavigate()
  const state = useStore()
  const [filter, setFilter] = useState<Filter>('all')

  // Open reports, sorted by category severity, then corroboration count, then newest.
  const rows = state.reports
    .filter((r) => r.status === 'Unverified' || r.status === 'Pending Review')
    .map((report) => ({
      report,
      category: findCategory(state, report.category_id)!,
      corroborations: getCorroborations(state, report.report_id).length,
    }))
    .sort(
      (a, b) =>
        b.category.severity_weight - a.category.severity_weight ||
        b.corroborations - a.corroborations ||
        b.report.created_at.localeCompare(a.report.created_at),
    )

  const counts = {
    all: rows.length,
    'Pending Review': rows.filter((r) => r.report.status === 'Pending Review').length,
    Unverified: rows.filter((r) => r.report.status === 'Unverified').length,
  }
  const visible = filter === 'all' ? rows : rows.filter((r) => r.report.status === filter)

  const reporterName = (r: IncidentReport) =>
    r.anonymous_flag ? ANONYMOUS_REPORTER : (findUser(state, r.user_id)?.name ?? '')

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <h1 className="text-xl font-semibold">Review Queue</h1>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="Pending Review">Pending Review ({counts['Pending Review']})</TabsTrigger>
          <TabsTrigger value="Unverified">Unverified ({counts.Unverified})</TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reports waiting for review.</p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Corroborations</TableHead>
                <TableHead>Reported</TableHead>
                <TableHead>Reporter</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(({ report, category, corroborations }) => {
                const open = () => navigate(`/console/queue/${report.report_id}`)
                return (
                  <TableRow
                    key={report.report_id}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open ${formatReportId(report.report_id)}`}
                    className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                    onClick={open}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') open()
                    }}
                  >
                    <TableCell className="font-mono">{formatReportId(report.report_id)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {category.name}
                        <SeverityBadge level={weightToLevel(category.severity_weight)} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={report.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{corroborations}</TableCell>
                    <TableCell className="text-muted-foreground">{relativeTime(report.created_at)}</TableCell>
                    <TableCell>{reporterName(report)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
