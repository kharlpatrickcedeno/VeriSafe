// Owner: Cedeño
import { Link } from 'react-router'

export function CorroborationList({ items }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No matching reports nearby.</p>
  }

  return (
    <ul className="divide-y rounded-lg border">
      {items.map((item) => (
        <li key={item.reportId}>
          <Link
            to={`/console/queue/${item.reportId}`}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="font-medium">{item.category}</span>
            <span className="text-muted-foreground tabular-nums">
              {Math.round(item.distanceMeters)} m away · {formatOffset(item.minutesApart)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function formatOffset(minutes) {
  if (minutes === 0) return 'same minute'
  return `${Math.abs(minutes)} min ${minutes < 0 ? 'before' : 'after'}`
}
