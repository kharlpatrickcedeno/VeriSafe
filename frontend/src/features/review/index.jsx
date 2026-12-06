// Owner: Cedeño
import { ClipboardList, ListChecks } from 'lucide-react'
import { AssignmentsPage } from './AssignmentsPage'
import { ReviewDetailPage } from './ReviewDetailPage'
import { ReviewQueuePage } from './ReviewQueuePage'

const review = {
  id: 'review',
  name: 'Report Reviewing & Verification',
  owner: 'Cedeño',
  routes: [
    { path: '/console/queue', element: <ReviewQueuePage />, surface: 'console', label: 'Review queue' },
    { path: '/console/queue/:id', element: <ReviewDetailPage />, surface: 'console' },
    { path: '/console/assignments', element: <AssignmentsPage />, surface: 'console', label: 'My assignments' },
  ],
  phoneTabs: [],
  consoleNav: [
    { to: '/console/queue', label: 'Review Queue', icon: ListChecks, order: 10 },
    { to: '/console/assignments', label: 'Assignments', icon: ClipboardList, order: 20 },
  ],
}

export default review
