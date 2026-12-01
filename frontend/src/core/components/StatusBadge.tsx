// Owner: Common
import { Badge } from '@/components/ui/badge'
import type { ReportStatus } from '@/core/types'
import { STATUS_LABEL } from '@/lib/format'
import { cn } from '@/lib/utils'

// Report status: outline badge with a colored dot. (Severity uses solid badges.)
const DOT: Record<ReportStatus, string> = {
  UNVERIFIED: 'bg-zinc-400',
  PENDING_REVIEW: 'bg-amber-500',
  CONFIRMED: 'bg-blue-600',
  DISMISSED: 'bg-zinc-300',
}

export function StatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(status === 'DISMISSED' && 'text-muted-foreground', className)}>
      <span aria-hidden className={cn('size-1.5 rounded-full', DOT[status])} />
      {STATUS_LABEL[status]}
    </Badge>
  )
}
