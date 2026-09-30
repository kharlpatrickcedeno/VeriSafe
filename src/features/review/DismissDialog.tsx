import { useState } from 'react'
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
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { formatReportId } from '@/lib/format'
import { DISMISS_REASONS, type DismissReason } from '@/lib/logic'
import { useStore } from '@/lib/store'

interface DismissDialogProps {
  reportId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onDismissed: () => void
}

export function DismissDialog({ reportId, open, onOpenChange, onDismissed }: DismissDialogProps) {
  const dismissReport = useStore((s) => s.dismissReport)
  const [reason, setReason] = useState<DismissReason | ''>('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<{ reason?: string; note?: string }>({})

  function submit(event: React.MouseEvent) {
    const next: typeof errors = {}
    if (!reason) next.reason = 'Choose a reason.'
    if (reason === 'Other' && !note.trim()) next.note = 'Add a note explaining the reason.'
    setErrors(next)
    if (!reason || next.note) {
      event.preventDefault() // keep the dialog open
      return
    }
    dismissReport(reportId, reason, note)
    onDismissed()
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Dismiss {formatReportId(reportId)}?</AlertDialogTitle>
          <AlertDialogDescription>
            The reporter will be notified with the reason. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-2">
          <Label id="reason-label">Reason</Label>
          <RadioGroup
            value={reason}
            onValueChange={(v) => {
              setReason(v as DismissReason)
              setErrors({})
            }}
            aria-labelledby="reason-label"
            aria-describedby={errors.reason ? 'reason-error' : undefined}
          >
            {DISMISS_REASONS.map((r) => (
              <div key={r} className="flex items-center gap-2">
                <RadioGroupItem id={`reason-${r}`} value={r} />
                <Label htmlFor={`reason-${r}`} className="font-normal">
                  {r}
                </Label>
              </div>
            ))}
          </RadioGroup>
          {errors.reason && (
            <p id="reason-error" className="text-sm text-destructive">
              {errors.reason}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dismiss-note">Note{reason === 'Other' ? '' : ' (optional)'}</Label>
          <Textarea
            id="dismiss-note"
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              if (errors.note) setErrors((er) => ({ ...er, note: undefined }))
            }}
            aria-invalid={!!errors.note}
            aria-describedby={errors.note ? 'note-error' : undefined}
          />
          {errors.note && (
            <p id="note-error" className="text-sm text-destructive">
              {errors.note}
            </p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={submit}>
            Dismiss report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
