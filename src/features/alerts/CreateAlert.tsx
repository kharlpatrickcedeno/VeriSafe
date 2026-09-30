import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { MapView } from '@/components/MapView'
import { SeverityBadge } from '@/components/SeverityBadge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatAlertId, formatReportId, SEVERITY_HEX } from '@/lib/format'
import { getRecipients, suggestedSeverity, type DispatchResult } from '@/lib/logic'
import { findCategory, findReport, latestReview, useStore } from '@/lib/store'
import type { AlertSeverity } from '@/lib/types'

const SEVERITIES: AlertSeverity[] = ['Advisory', 'Warning', 'Critical']
const DEFAULT_RADIUS = 200

/** Zoom level that keeps the whole radius circle in view. */
const zoomForRadius = (radius: number) => (radius <= 150 ? 17 : radius <= 350 ? 16 : radius <= 700 ? 15 : 14)

const BackToAlerts = () => (
  <Link to="/console/alerts" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
    <ChevronLeft aria-hidden className="size-4" />
    Alerts
  </Link>
)

export function CreateAlert() {
  const [params] = useSearchParams()
  const state = useStore()
  const report = findReport(state, Number(params.get('report')))

  if (!report || report.status !== 'Confirmed') {
    return (
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <BackToAlerts />
        <p className="text-sm text-muted-foreground">Choose a confirmed incident from Alerts to create an alert.</p>
      </div>
    )
  }
  // Keyed so the form resets if the officer opens a different report.
  return <CreateAlertForm key={report.report_id} reportId={report.report_id} />
}

function CreateAlertForm({ reportId }: { reportId: number }) {
  const state = useStore()
  const report = findReport(state, reportId)!
  const category = findCategory(state, report.category_id)!
  const priority = latestReview(state, reportId)?.priority_level

  const [title, setTitle] = useState(`${category.name} reported on campus`)
  const [message, setMessage] = useState('')
  const [severity, setSeverity] = useState<AlertSeverity>(suggestedSeverity(priority))
  const [radius, setRadius] = useState(DEFAULT_RADIUS)
  const [errors, setErrors] = useState<{ title?: string; message?: string }>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState<DispatchResult | null>(null)

  const position: [number, number] = [report.latitude, report.longitude]
  const recipientCount = getRecipients(state, report.latitude, report.longitude, radius).length
  const code = formatReportId(reportId)

  function openConfirm() {
    const next: typeof errors = {}
    if (!title.trim()) next.title = 'Enter a title.'
    if (!message.trim()) next.message = 'Enter the message and safety instructions.'
    setErrors(next)
    if (next.title) document.getElementById('alert-title')?.focus()
    else if (next.message) document.getElementById('alert-message')?.focus()
    else setConfirmOpen(true)
  }

  function dispatch() {
    const outcome = state.dispatchAlert({ report_id: reportId, title, message, severity, radius_meters: radius })
    setResult(outcome)
    toast.success(`${formatAlertId(outcome.alert_id)} sent.`)
  }

  if (result) {
    return (
      <div className="flex max-w-xl flex-col gap-6 p-4 md:p-6">
        <BackToAlerts />
        <h1 className="text-xl font-semibold">{formatAlertId(result.alert_id)} sent</h1>
        <dl className="grid grid-cols-3 gap-3">
          {[
            ['Recipients', result.recipients],
            ['Delivered', result.delivered],
            ['Failed', result.failed],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {result.failed > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">Not delivered (no registered device)</p>
            <ul className="list-inside list-disc text-sm text-muted-foreground">
              {result.failed_users.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        )}
        <Button asChild variant="outline" className="self-start">
          <Link to="/console/alerts">Back to alerts</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-2">
        <BackToAlerts />
        <h1 className="text-xl font-semibold">Create alert</h1>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          For <span className="font-mono text-foreground">{code}</span>
          <span className="text-foreground">{category.name}</span>
          {priority && <SeverityBadge level={priority} />}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="alert-title">Title</Label>
            <Input
              id="alert-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? 'title-error' : undefined}
            />
            {errors.title && (
              <p id="title-error" className="text-sm text-destructive">
                {errors.title}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="alert-message">Message and safety instructions</Label>
            <Textarea
              id="alert-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? 'message-error' : undefined}
            />
            {errors.message && (
              <p id="message-error" className="text-sm text-destructive">
                {errors.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label id="severity-label">Severity</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              value={severity}
              onValueChange={(v) => v && setSeverity(v as AlertSeverity)}
              aria-labelledby="severity-label"
            >
              {SEVERITIES.map((s) => (
                <ToggleGroupItem key={s} value={s} className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label id="radius-label">Radius</Label>
              <span className="text-sm tabular-nums">{radius} m</span>
            </div>
            <Slider
              min={50}
              max={1000}
              step={50}
              value={[radius]}
              onValueChange={([v]) => setRadius(v)}
              aria-labelledby="radius-label"
            />
          </div>

          <Button className="self-start" onClick={openConfirm}>
            Dispatch alert
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <MapView
            center={position}
            zoom={zoomForRadius(radius)}
            label={`Alert area: ${radius} meters around ${code}`}
            className="h-80"
            markers={[{ id: reportId, position }]}
            circles={[{ id: 'radius', center: position, radius, color: SEVERITY_HEX[severity] }]}
          />
          <p className="text-sm font-medium" aria-live="polite">
            {recipientCount} {recipientCount === 1 ? 'user' : 'users'} in range
          </p>
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dispatch this alert?</AlertDialogTitle>
            <AlertDialogDescription>Alerts can't be recalled once sent.</AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Severity</dt>
            <dd>
              <SeverityBadge level={severity} />
            </dd>
            <dt className="text-muted-foreground">Radius</dt>
            <dd>{radius} m</dd>
            <dt className="text-muted-foreground">Recipients</dt>
            <dd>
              {recipientCount} {recipientCount === 1 ? 'user' : 'users'}
            </dd>
          </dl>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={dispatch}>Dispatch</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
