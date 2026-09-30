import { Link } from 'react-router'
import { toast } from 'sonner'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCoords, formatReportId } from '@/lib/format'
import { SIGNED_IN_OFFICER_ID } from '@/lib/seed'
import { findCategory, findReport, latestReview, useStore } from '@/lib/store'
import type { AssignmentStatus } from '@/lib/types'

const STATUSES: AssignmentStatus[] = ['Assigned', 'En Route', 'On Scene', 'Resolved']

export function Assignments() {
  const state = useStore()
  const assignments = state.assignments
    .filter((a) => a.officer_id === SIGNED_IN_OFFICER_ID)
    .sort((a, b) => b.assigned_at.localeCompare(a.assigned_at))

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <h1 className="text-xl font-semibold">Assignments</h1>
      {assignments.length === 0 ? (
        <p className="text-sm text-muted-foreground">You have no assignments.</p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="w-44">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((a) => {
                const report = findReport(state, a.report_id)!
                const priority = latestReview(state, a.report_id)?.priority_level
                const code = formatReportId(a.report_id)
                return (
                  <TableRow key={a.assignment_id}>
                    <TableCell className="font-mono">
                      <Link to={`/console/queue/${a.report_id}`} className="text-primary hover:underline">
                        {code}
                      </Link>
                    </TableCell>
                    <TableCell>{findCategory(state, report.category_id)?.name}</TableCell>
                    <TableCell>{priority && <SeverityBadge level={priority} />}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCoords(report.latitude, report.longitude)}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={a.status}
                        onValueChange={(value) => {
                          state.setAssignmentStatus(a.assignment_id, value as AssignmentStatus)
                          toast.success(`${code} marked ${value}.`)
                        }}
                      >
                        <SelectTrigger className="w-full" aria-label={`Status for ${code}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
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
