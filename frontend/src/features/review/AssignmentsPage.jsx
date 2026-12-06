// Owner: Cedeño
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { formatCoords, formatReportId } from '@/lib/format'
import { useMyAssignments, useUpdateAssignment } from './api'
import { AssignmentStatusSelect } from './components/AssignmentStatusSelect'

export function AssignmentsPage() {
  const assignments = useMyAssignments()
  const updateAssignment = useUpdateAssignment()

  function handleStatusChange(assignment, status) {
    updateAssignment.mutate(
      { assignmentId: assignment.assignmentId, status },
      {
        onSuccess: () => toast.success(`${formatReportId(assignment.reportId)} status updated.`),
        onError: (error) => toast.error(error.message),
      },
    )
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <h1 className="text-lg font-semibold">My assignments</h1>
      {assignments.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading assignments…
        </p>
      ) : assignments.isError ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn't load your assignments: {assignments.error.message}
        </p>
      ) : assignments.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing assigned to you.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {assignments.data.map((assignment) => {
            const saving =
              updateAssignment.isPending && updateAssignment.variables.assignmentId === assignment.assignmentId
            // Show the picked status while it saves, instead of snapping back to the old one.
            const status = saving ? updateAssignment.variables.status : assignment.status
            return (
              <li key={assignment.assignmentId}>
                <AssignmentCard
                  assignment={assignment}
                  status={status}
                  saving={saving}
                  onStatusChange={(status) => handleStatusChange(assignment, status)}
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function AssignmentCard({ assignment, status, saving, onStatusChange }) {
  return (
    <Card size="sm" className="h-full">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <span className="tabular-nums">{formatReportId(assignment.reportId)}</span>
          {assignment.priority && <SeverityBadge level={assignment.priority} />}
        </CardTitle>
        <CardDescription>{assignment.category}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex-row flex-wrap items-center justify-between">
        <span className="text-muted-foreground tabular-nums">
          {formatCoords(assignment.latitude, assignment.longitude)}
        </span>
        <AssignmentStatusSelect value={status} onChange={onStatusChange} disabled={saving} />
      </CardContent>
    </Card>
  )
}
