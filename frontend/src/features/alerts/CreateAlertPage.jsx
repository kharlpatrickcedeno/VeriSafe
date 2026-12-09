// Owner: Luyao
import { ArrowLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { MapView } from '@/core/components/MapView'
import { SEVERITY_HEX, formatReportId } from '@/lib/format'
import { useAlertDraft, useDispatchAlert, useRecipientPreview } from './api'
import { DeliverySummaryCard } from './components/DeliverySummaryCard'
import { DispatchConfirmDialog } from './components/DispatchConfirmDialog'

const SEVERITIES = [
  { value: 'ADVISORY', label: 'Advisory' },
  { value: 'WARNING', label: 'Warning' },
  { value: 'CRITICAL', label: 'Critical' },
]

export function CreateAlertPage() {
  const [searchParams] = useSearchParams()
  const reportId = searchParams.get('report')
  const draft = useAlertDraft(reportId)

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/console/alerts">
            <ArrowLeft className="size-4" />
            Alerts
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">Create alert</h1>
      </div>

      {!reportId ? (
        <p className="text-sm text-muted-foreground">
          Select a confirmed incident from the <Link to="/console/alerts" className="underline">alerts list</Link>.
        </p>
      ) : draft.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading incident details…
        </p>
      ) : draft.isError ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn't load incident: {draft.error.message}
        </p>
      ) : (
        <CreateAlertForm key={draft.data.reportId} draft={draft.data} />
      )}
    </div>
  )
}

function CreateAlertForm({ draft }) {
  const [title, setTitle] = useState(draft.suggestedTitle)
  const [message, setMessage] = useState('')
  const [severity, setSeverity] = useState(draft.suggestedSeverity)
  const [radiusMeters, setRadiusMeters] = useState(draft.defaultRadiusMeters)
  const [submitted, setSubmitted] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState(null)

  const titleRef = useRef(null)
  const messageRef = useRef(null)

  const preview = useRecipientPreview(draft.reportId, radiusMeters)
  const dispatch = useDispatchAlert()

  if (result) {
    return <DeliverySummaryCard result={result} />
  }

  const titleError = submitted && !title.trim() ? 'Enter an alert title.' : null
  const messageError = submitted && !message.trim() ? 'Enter safety instructions for recipients.' : null
  const recipientCount = preview.data?.recipientCount ?? 0

  function handleValidate(event) {
    event.preventDefault()
    setSubmitted(true)
    if (!title.trim()) {
      titleRef.current?.focus()
      return
    }
    if (!message.trim()) {
      messageRef.current?.focus()
      return
    }
    setConfirmOpen(true)
  }

  async function handleDispatch() {
    try {
      const created = await dispatch.mutateAsync({
        reportId: draft.reportId,
        title: title.trim(),
        message: message.trim(),
        severity,
        radiusMeters,
      })
      setConfirmOpen(false)
      setResult(created)
      toast.success('Campus alert dispatched.')
    } catch (error) {
      setConfirmOpen(false)
      toast.error(error.message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={handleValidate} className="grid gap-5">
        {draft.alreadyHasAlert && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" role="status">
            An alert has already been sent for this incident.
          </p>
        )}
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <p className="font-medium">
            {formatReportId(draft.reportId)} · {draft.category}
          </p>
          <p className="mt-1 text-muted-foreground">{draft.description}</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="alert-title">Title</Label>
          <Input
            ref={titleRef}
            id="alert-title"
            value={title}
            maxLength={150}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(titleError)}
          />
          {titleError && (
            <p className="text-sm text-destructive" role="alert">
              {titleError}
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="alert-message">Safety instructions</Label>
          <Textarea
            ref={messageRef}
            id="alert-message"
            rows={4}
            maxLength={1000}
            placeholder="Tell campus users what happened and what action to take."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={Boolean(messageError)}
          />
          {messageError && (
            <p className="text-sm text-destructive" role="alert">
              {messageError}
            </p>
          )}
        </div>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Severity</legend>
          <ToggleGroup
            type="single"
            variant="outline"
            value={severity}
            onValueChange={(value) => value && setSeverity(value)}
            className="flex-wrap"
          >
            {SEVERITIES.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value}>
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </fieldset>

        <div className="grid gap-3">
          <div className="flex items-center justify-between text-sm">
            <Label htmlFor="alert-radius">Alert radius</Label>
            <span className="font-medium tabular-nums">{radiusMeters} m</span>
          </div>
          <Slider
            id="alert-radius"
            min={50}
            max={1000}
            step={50}
            value={[radiusMeters]}
            onValueChange={([value]) => setRadiusMeters(value)}
          />
          <p className="text-sm text-muted-foreground" role="status">
            {preview.isPending
              ? 'Calculating users in range…'
              : `${recipientCount} ${recipientCount === 1 ? 'user' : 'users'} in range`}
          </p>
        </div>

        <div>
          <Button type="submit" disabled={dispatch.isPending}>
            Dispatch alert
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Alert coverage preview</p>
        <MapView
          center={[draft.latitude, draft.longitude]}
          zoom={17}
          markers={[
            {
              id: draft.reportId,
              position: [draft.latitude, draft.longitude],
              popup: draft.category,
            },
          ]}
          circles={[
            {
              id: 'alert-radius-preview',
              center: [draft.latitude, draft.longitude],
              radius: radiusMeters,
              color: SEVERITY_HEX[severity],
            },
          ]}
          label="Alert radius preview map"
          className="h-80 lg:h-full lg:min-h-96"
        />
      </div>

      <DispatchConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        severity={severity}
        radiusMeters={radiusMeters}
        recipientCount={recipientCount}
        onConfirm={handleDispatch}
        pending={dispatch.isPending}
      />
    </div>
  )
}
