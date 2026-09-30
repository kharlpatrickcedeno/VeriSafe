import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatReportId } from '@/lib/format'
import { useStore } from '@/lib/store'
import type { Priority } from '@/lib/types'

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Critical']

interface ConfirmDialogProps {
  reportId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmed: (priority: Priority) => void
}

export function ConfirmDialog({ reportId, open, onOpenChange, onConfirmed }: ConfirmDialogProps) {
  const users = useStore((s) => s.users)
  const confirmReport = useStore((s) => s.confirmReport)
  const officers = users.filter((u) => u.role === 'security')

  const [priority, setPriority] = useState<Priority | ''>('')
  const [officerIds, setOfficerIds] = useState<number[]>([])
  const [errors, setErrors] = useState<{ priority?: string; officers?: string }>({})

  function toggleOfficer(id: number, checked: boolean) {
    setOfficerIds((ids) => (checked ? [...ids, id] : ids.filter((x) => x !== id)))
    setErrors((e) => ({ ...e, officers: undefined }))
  }

  function submit() {
    const next: typeof errors = {}
    if (!priority) next.priority = 'Choose a priority.'
    if (officerIds.length === 0) next.officers = 'Assign at least one officer.'
    setErrors(next)
    if (!priority || officerIds.length === 0) return
    confirmReport(reportId, priority, officerIds)
    onConfirmed(priority)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm {formatReportId(reportId)}</DialogTitle>
          <DialogDescription>Set a priority and assign officers to respond.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label id="priority-label">Priority</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={priority}
            onValueChange={(v) => {
              setPriority(v as Priority | '')
              setErrors((e) => ({ ...e, priority: undefined }))
            }}
            aria-labelledby="priority-label"
            aria-describedby={errors.priority ? 'priority-error' : undefined}
          >
            {PRIORITIES.map((p) => (
              <ToggleGroupItem key={p} value={p} className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                {p}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {errors.priority && (
            <p id="priority-error" className="text-sm text-destructive">
              {errors.priority}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-2" aria-describedby={errors.officers ? 'officers-error' : undefined}>
          <legend className="mb-2 text-sm font-medium">Assign officers</legend>
          {officers.map((o) => (
            <div key={o.user_id} className="flex items-center gap-2">
              <Checkbox
                id={`officer-${o.user_id}`}
                checked={officerIds.includes(o.user_id)}
                onCheckedChange={(checked) => toggleOfficer(o.user_id, checked === true)}
              />
              <Label htmlFor={`officer-${o.user_id}`} className="font-normal">
                {o.name}
              </Label>
            </div>
          ))}
          {errors.officers && (
            <p id="officers-error" className="text-sm text-destructive">
              {errors.officers}
            </p>
          )}
        </fieldset>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>Confirm report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
