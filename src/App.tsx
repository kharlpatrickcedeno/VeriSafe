import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { ConsoleLayout } from '@/components/ConsoleLayout'
import { PhoneFrame } from '@/components/PhoneFrame'
import { Toaster } from '@/components/ui/sonner'
import { AlertDetail } from '@/features/alerts/AlertDetail'
import { AlertsPage } from '@/features/alerts/AlertsPage'
import { CreateAlert } from '@/features/alerts/CreateAlert'
import { Inbox } from '@/features/alerts/Inbox'
import { IncidentMap } from '@/features/alerts/IncidentMap'
import { IncomingAlert } from '@/features/alerts/IncomingAlert'
import { MyReports } from '@/features/reporting/MyReports'
import { NewReport } from '@/features/reporting/NewReport'
import { ReportDetail } from '@/features/reporting/ReportDetail'
import { Submitted } from '@/features/reporting/Submitted'
import { Assignments } from '@/features/review/Assignments'
import { Queue } from '@/features/review/Queue'
import { ReviewDetail } from '@/features/review/ReviewDetail'
import { IndexPage } from './IndexPage'

const router = createBrowserRouter([
  { path: '/', element: <IndexPage /> },
  {
    path: '/app',
    element: <PhoneFrame banner={<IncomingAlert />} />,
    children: [
      { index: true, element: <Navigate to="/app/report" replace /> },
      { path: 'report', element: <NewReport /> },
      { path: 'report/submitted/:id', element: <Submitted /> },
      { path: 'reports', element: <MyReports /> },
      { path: 'reports/:id', element: <ReportDetail /> },
      { path: 'map', element: <IncidentMap /> },
      { path: 'inbox', element: <Inbox /> },
      { path: 'alerts/:id', element: <AlertDetail /> },
    ],
  },
  {
    path: '/console',
    element: <ConsoleLayout />,
    children: [
      { index: true, element: <Navigate to="/console/queue" replace /> },
      { path: 'queue', element: <Queue /> },
      { path: 'queue/:id', element: <ReviewDetail /> },
      { path: 'assignments', element: <Assignments /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'alerts/new', element: <CreateAlert /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-center" />
    </>
  )
}
