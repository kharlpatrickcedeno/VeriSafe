// Owner: Common
import { Navigate } from 'react-router'

/** /app and /console: open the first tab or nav item, or say there's nothing yet. */
export function FrameHome({ firstPath }: { firstPath?: string }) {
  if (firstPath) return <Navigate to={firstPath} replace />
  return <p className="p-6 text-sm text-muted-foreground">No features enabled yet.</p>
}
