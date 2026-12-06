// Owner: Cedeño
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useUsers } from '@/core/api/users'

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

export function ConfirmDialog({ open, onOpenChange, onSubmit, pending }) {
  const officers = useUsers('SECURITY')
  const [priority, setPriority] = useState('')
  const [officerIds, setOfficerIds] = useState([])
  const [submitted, setSubmitted] = useState(false)

  const priorityError = submitted && !priority ? 'Choose a priority.' : null
  const officersError = submitted && officerIds.length === 0 ? 'Assign at least one officer.' : null

  function toggleOfficer(userId, checked) {
    setOfficerIds(checked ? [...officerIds, userId] : officerIds.filter((officerId) => officerId !== userId))
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    if (!priority || officerIds.length === 0) return
    onSubmit({ priority, officerIds })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Confirm report</DialogTitle>
            <DialogDescription>Set a priority and assign officers to respond.</DialogDescription>
          </DialogHeader>

          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">Priority</legend>
            <ToggleGroup
              type="single"
              variant="outline"
              value={priority}
              onValueChange={setPriority}
              className="flex-wrap"
            >
              {PRIORITIES.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value}>
                  {option.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {priorityError && (
              <p className="text-sm text-destructive" role="alert">
                {priorityError}
              </p>
            )}
          </fieldset>

          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">Officers</legend>
            {officers.isPending ? (
              <p className="text-sm text-muted-foreground" role="status">
                Loading officers…
              </p>
            ) : officers.isError ? (
              <p className="text-sm text-destructive" role="alert">
                Couldn't load officers: {officers.error.message}
              </p>
            ) : officers.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">No security officers found.</p>
            ) : (
              officers.data.map((user) => (
                <div key={user.userId} className="flex items-center gap-2">
                  <Checkbox
                    id={`officer-${user.userId}`}
                    checked={officerIds.includes(user.userId)}
                    onCheckedChange={(checked) => toggleOfficer(user.userId, checked === true)}
                  />
                  <Label htmlFor={`officer-${user.userId}`} className="font-normal">
                    {user.name}
                  </Label>
                </div>
              ))
            )}
            {officersError && (
              <p className="text-sm text-destructive" role="alert">
                {officersError}
              </p>
            )}
          </fieldset>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? 'Confirming…' : 'Confirm report'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
