// Owner: Cedeño
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'

const REASONS = ['False report', 'Duplicate', 'Insufficient information', 'Other']

export function DismissDialog({ open, onOpenChange, onSubmit, pending }) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)

  function handleReasonChange(value) {
    setReason(value)
    setError(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const isOther = reason === 'Other'
    if (!reason) {
      setError('Choose a reason.')
    } else if (isOther && !note.trim()) {
      setError('Add a note for Other.')
    } else {
      setError(null)
      onSubmit({ reason, note: isOther ? note.trim() : '' })
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <form onSubmit={handleSubmit} className="grid gap-6">
          <AlertDialogHeader>
            <AlertDialogTitle>Dismiss report</AlertDialogTitle>
            <AlertDialogDescription>Choose why this report is being dismissed. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>

          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">Reason</legend>
            <RadioGroup value={reason} onValueChange={handleReasonChange}>
              {REASONS.map((option, index) => (
                <div key={option} className="flex items-center gap-2">
                  <RadioGroupItem id={`dismiss-reason-${index}`} value={option} />
                  <Label htmlFor={`dismiss-reason-${index}`} className="font-normal">
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </fieldset>

          {reason === 'Other' && (
            <div className="grid gap-2">
              <Label htmlFor="dismiss-note">Note</Label>
              <Textarea
                id="dismiss-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={400}
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? 'Dismissing…' : 'Dismiss report'}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
