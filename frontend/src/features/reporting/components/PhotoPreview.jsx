import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

export function PhotoPreview({ file, onRemove }) {
  const [previewUrl] = useState(() => URL.createObjectURL(file))
  const [previewError, setPreviewError] = useState(false)

  useEffect(() => () => URL.revokeObjectURL(previewUrl), [previewUrl])

  return (
    <div className="relative size-20 overflow-hidden rounded-md border bg-muted">
      {!previewError ? (
        <img
          src={previewUrl}
          alt={`Selected photo: ${file.name}`}
          className="size-full object-cover"
          onError={() => setPreviewError(true)}
        />
      ) : (
        <span className="flex size-full items-center justify-center px-1 text-center text-xs text-muted-foreground">
          Preview unavailable
        </span>
      )}
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-foreground shadow-sm"
        onClick={onRemove}
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </div>
  )
}
