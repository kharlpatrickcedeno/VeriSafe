import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DEMO_USER_ID } from '@/lib/seed'
import { useStore } from '@/lib/store'

interface Section {
  name: string
  owner: string
  actor: string
  screens: { label: string; to: string }[]
}

export function IndexPage() {
  const reports = useStore((s) => s.reports)
  const alerts = useStore((s) => s.alerts)
  const resetDemo = useStore((s) => s.resetDemo)

  // Example records for screens that need an ID.
  const demoReport = reports.findLast((r) => r.user_id === DEMO_USER_ID)
  const queueReport = reports.find((r) => r.status === 'Pending Review' || r.status === 'Unverified')
  const confirmedReport = reports.find((r) => r.status === 'Confirmed')
  const alert = alerts.at(-1)

  const sections: Section[] = [
    {
      name: 'Feature 1 — Incident Reporting',
      owner: 'Hermosada',
      actor: 'Campus User',
      screens: [
        { label: 'New report', to: '/app/report' },
        ...(demoReport
          ? [{ label: 'Submission confirmation', to: `/app/report/submitted/${demoReport.report_id}` }]
          : []),
        { label: 'My Reports', to: '/app/reports' },
        ...(demoReport ? [{ label: 'Report detail', to: `/app/reports/${demoReport.report_id}` }] : []),
      ],
    },
    {
      name: 'Feature 2 — Report Reviewing & Verification',
      owner: 'Cedeño',
      actor: 'Security Personnel',
      screens: [
        { label: 'Review queue', to: '/console/queue' },
        ...(queueReport ? [{ label: 'Report detail', to: `/console/queue/${queueReport.report_id}` }] : []),
        { label: 'Assignments', to: '/console/assignments' },
      ],
    },
    {
      name: 'Feature 3 — Alerts & Notifications',
      owner: 'Luyao',
      actor: 'Security Personnel → Campus User',
      screens: [
        { label: 'Alerts', to: '/console/alerts' },
        {
          label: 'Create alert',
          to: confirmedReport ? `/console/alerts/new?report=${confirmedReport.report_id}` : '/console/alerts/new',
        },
        ...(alert ? [{ label: 'Alert detail (phone)', to: `/app/alerts/${alert.alert_id}` }] : []),
        { label: 'Incident map (phone)', to: '/app/map' },
        { label: 'Inbox (phone)', to: '/app/inbox' },
      ],
    },
  ]

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">VeriSafe</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Campus safety reporting and verification system. Clickable prototype, CIT-U BSIT.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            resetDemo()
            toast.success('Demo data reset.')
          }}
        >
          Reset demo data
        </Button>
      </div>

      <div className="mt-8 flex flex-col gap-6">
        {sections.map((section) => (
          <section key={section.name} className="rounded-lg border p-5">
            <h2 className="font-semibold">{section.name}</h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Owner</dt>
              <dd>{section.owner}</dd>
              <dt className="text-muted-foreground">Actor</dt>
              <dd>{section.actor}</dd>
            </dl>
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {section.screens.map((screen) => (
                <li key={screen.label}>
                  <Link to={screen.to} className="text-primary underline-offset-4 hover:underline">
                    {screen.label}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-muted-foreground">{screen.to}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
