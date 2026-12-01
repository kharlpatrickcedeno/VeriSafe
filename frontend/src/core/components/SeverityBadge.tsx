// Owner: Common
import { Badge } from '@/components/ui/badge'
import type { Priority, Severity } from '@/core/types'
import { LEVEL_LABEL } from '@/lib/format'
import { cn } from '@/lib/utils'

// Priority and alert severity: solid badges. (Report status uses outline badges.)
const STYLE: Record<Priority | Severity, string> = {
  LOW: 'bg-slate-600 text-white',
  ADVISORY: 'bg-slate-600 text-white',
  MEDIUM: 'bg-amber-400 text-amber-950',
  WARNING: 'bg-amber-400 text-amber-950',
  HIGH: 'bg-orange-600 text-white',
  CRITICAL: 'bg-red-600 text-white',
}

export function SeverityBadge({ level, className }: { level: Priority | Severity; className?: string }) {
  return <Badge className={cn(STYLE[level], className)}>{LEVEL_LABEL[level]}</Badge>
}
