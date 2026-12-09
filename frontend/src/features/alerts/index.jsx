// Owner: Luyao
import { Bell, MapPin, Megaphone } from 'lucide-react'
import { AlertDetailPage } from './AlertDetailPage'
import { AlertsConsolePage } from './AlertsConsolePage'
import { CreateAlertPage } from './CreateAlertPage'
import { InboxPage } from './InboxPage'
import { IncidentMapPage } from './IncidentMapPage'
import { InboxUnreadBadge } from './components/InboxUnreadBadge'
import { IncomingAlertBanner } from './components/IncomingAlertBanner'

const alerts = {
  id: 'alerts',
  name: 'Alerts & Notifications',
  owner: 'Luyao',
  routes: [
    { path: '/console/alerts', element: <AlertsConsolePage />, surface: 'console', label: 'Alerts' },
    { path: '/console/alerts/new', element: <CreateAlertPage />, surface: 'console' },
    { path: '/app/map', element: <IncidentMapPage />, surface: 'app', label: 'Incident map' },
    { path: '/app/inbox', element: <InboxPage />, surface: 'app', label: 'Inbox' },
    { path: '/app/alerts/:id', element: <AlertDetailPage />, surface: 'app' },
  ],
  phoneTabs: [
    { to: '/app/map', label: 'Map', icon: MapPin, order: 30 },
    { to: '/app/inbox', label: 'Inbox', icon: Bell, order: 40, badge: InboxUnreadBadge },
  ],
  consoleNav: [{ to: '/console/alerts', label: 'Alerts', icon: Megaphone, order: 30 }],
  phoneBanner: IncomingAlertBanner,
}

export default alerts
