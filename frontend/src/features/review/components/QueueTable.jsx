// Owner: Cedeño
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SeverityBadge } from '@/core/components/SeverityBadge'
import { StatusBadge } from '@/core/components/StatusBadge'
import { formatReportId, relativeTime, weightToLevel } from '@/lib/format'

// Smaller text and cell padding on phones so the four visible columns fit at 390px.
const COMPACT_ON_PHONES = 'text-xs sm:text-sm [&_td]:px-1.5 [&_th]:px-1.5 sm:[&_td]:px-2 sm:[&_th]:px-2'

export function QueueTable({ reports, onOpen }) {
  return (
    <Table className={COMPACT_ON_PHONES}>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Matches</TableHead>
          <TableHead className="hidden md:table-cell">Reported</TableHead>
          <TableHead className="hidden lg:table-cell">Reporter</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((report) => (
          <QueueRow
            key={report.reportId}
            report={report}
            corroborationCount={report.corroborationCount}
            onOpen={onOpen}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function QueueRow({ report, corroborationCount, onOpen }) {
  return (
    <TableRow
      tabIndex={0}
      onClick={() => onOpen(report.reportId)}
      onKeyDown={(event) => event.key === 'Enter' && onOpen(report.reportId)}
      className="cursor-pointer outline-none focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <TableCell className="font-medium tabular-nums">{formatReportId(report.reportId)}</TableCell>
      <TableCell className="whitespace-normal">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{report.category}</span>
          <SeverityBadge level={weightToLevel(report.severityWeight)} />
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge status={report.status} />
      </TableCell>
      <TableCell className="text-right tabular-nums">{corroborationCount}</TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">{relativeTime(report.createdAt)}</TableCell>
      <TableCell className="hidden lg:table-cell">{report.reporterName}</TableCell>
    </TableRow>
  )
}
