// Owner: Common
import { Link } from 'react-router'

export function NotFound() {
  return (
    <div className="p-6 text-sm">
      <p className="font-medium">Page not found.</p>
      <Link to="/" className="mt-2 inline-block text-primary underline-offset-4 hover:underline">
        Back to the index
      </Link>
    </div>
  )
}
