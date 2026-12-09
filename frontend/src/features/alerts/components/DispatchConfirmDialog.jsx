// Owner: Luyao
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
import { LEVEL_LABEL } from '@/lib/format'

export function DispatchConfirmDialog({ open, onOpenChange, severity, radiusMeters, recipientCount, onConfirm, pending }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Dispatch campus alert?</AlertDialogTitle>
          <AlertDialogDescription>
            {LEVEL_LABEL[severity]} alert covering {radiusMeters} m for {recipientCount}{' '}
            {recipientCount === 1 ? 'user' : 'users'} in range.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={pending}>
            {pending ? 'Dispatching…' : 'Dispatch alert'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
