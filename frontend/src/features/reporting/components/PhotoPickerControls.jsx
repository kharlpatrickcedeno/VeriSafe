import { ImagePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PhotoPickerControls({
  inputRef,
  showAddButton,
  disabled,
  processing,
  error,
  onFilesSelected,
  children,
}) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {children}
        {showAddButton && (
          <Button
            type="button"
            variant="outline"
            className="h-20 w-20 flex-col gap-1 px-2"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || processing}
          >
            <ImagePlus aria-hidden className="size-5" />
            <span className="text-xs">{processing ? 'Preparing…' : 'Add photo'}</span>
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        multiple
        className="sr-only"
        aria-label="Choose up to 3 JPEG or PNG photos"
        onChange={(event) => onFilesSelected(event.target.files ?? [])}
        disabled={disabled || processing}
      />
      <p className="text-xs text-muted-foreground">Optional. Up to 3 photos; each is resized to fit the 1 MB limit.</p>
      {(error || processing) && (
        <p className={error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'} role={error ? 'alert' : 'status'}>
          {error || 'Preparing photos…'}
        </p>
      )}
    </>
  )
}
