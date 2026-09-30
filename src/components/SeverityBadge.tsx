import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AlertSeverity, Priority } from '@/lib/types'

// Severity and priority: solid badges. (Report status uses outline badges instead.)
const STYLE: Record<Priority | AlertSeverity, string> = {
  Low: 'bg-slate-600 text-white',
  Advisory: 'bg-slate-600 text-white',
  Medium: 'bg-amber-400 text-amber-950',
  Warning: 'bg-amber-400 text-amber-950',
  High: 'bg-orange-600 text-white',
  Critical: 'bg-red-600 text-white',
}

export function SeverityBadge({
  level,
  className,
}: {
  level: Priority | AlertSeverity
  className?: string
}) {
  return <Badge className={cn(STYLE[level], className)}>{level}</Badge>
}

