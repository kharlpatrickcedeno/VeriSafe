import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ReportStatus } from '@/lib/types'

// Report status: outline badge with a colored dot. (Severity uses solid badges instead.)
const DOT: Record<ReportStatus, string> = {
  Unverified: 'bg-zinc-400',
  'Pending Review': 'bg-amber-500',
  Confirmed: 'bg-blue-600',
  Dismissed: 'bg-zinc-300',
}

export function StatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(status === 'Dismissed' && 'text-muted-foreground', className)}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', DOT[status])} />
      {status}
    </Badge>
  )
}
