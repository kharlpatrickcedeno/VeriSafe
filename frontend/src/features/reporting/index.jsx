// Owner: Hermosada
import { ClipboardList, FilePlus2 } from 'lucide-react'
import { MyReportsPage } from './MyReportsPage'
import { NewReportPage } from './NewReportPage'
import { ReportDetailPage } from './ReportDetailPage'
import { ReportSubmittedPage } from './ReportSubmittedPage'

const reporting = {
  id: 'reporting',
  name: 'Incident Reporting',
  owner: 'Hermosada',
  routes: [
    { path: '/app/report', element: <NewReportPage />, surface: 'app', label: 'New report' },
    { path: '/app/report/submitted/:id', element: <ReportSubmittedPage />, surface: 'app' },
    { path: '/app/reports', element: <MyReportsPage />, surface: 'app', label: 'My reports' },
    { path: '/app/reports/:id', element: <ReportDetailPage />, surface: 'app' },
  ],
  phoneTabs: [
    { to: '/app/report', label: 'Report', icon: FilePlus2, order: 10 },
    { to: '/app/reports', label: 'My Reports', icon: ClipboardList, order: 20 },
  ],
  consoleNav: [],
}

export default reporting
