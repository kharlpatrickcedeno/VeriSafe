// Owner: Hermosada
import { ImagePlus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

const MAX_PHOTOS = 3
const MAX_PHOTO_BYTES = 1024 * 1024

function loadBitmap(file) {
  if (typeof createImageBitmap !== 'function') {
    return Promise.reject(new Error('This browser cannot resize photos.'))
  }
  return createImageBitmap(file)
}

function canvasBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process this photo.'))),
      'image/jpeg',
      quality,
    )
  })
}

async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    throw new Error('Choose a JPEG or PNG photo.')
  }
  const bitmap = await loadBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    let scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
    let blob
    for (let attempt = 0; attempt < 6; attempt += 1) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not process this photo.')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.82, 0.68, 0.54, 0.4]) {
        blob = await canvasBlob(canvas, quality)
        if (blob.size <= MAX_PHOTO_BYTES) break
      }
      if (blob.size <= MAX_PHOTO_BYTES) break
      scale *= 0.75
    }
    if (!blob || blob.size > MAX_PHOTO_BYTES) {
      throw new Error('This photo could not be reduced below 1 MB. Choose a smaller image.')
    }
    const name = `${file.name.replace(/\.[^.]+$/, '') || 'report-photo'}.jpg`
    return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() })
  } finally {
    bitmap.close()
  }
}

export function ReportPhotoPicker({ photos, onChange, onProcessingChange, disabled = false }) {
  const inputRef = useRef(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  async function addFiles(files) {
    setError('')
    const selected = Array.from(files)
    if (photos.length + selected.length > MAX_PHOTOS) {
      setError('You can attach up to 3 photos.')
      return
    }
    setProcessing(true)
    onProcessingChange?.(true)
    try {
      const prepared = []
      for (const file of selected) prepared.push(await preparePhoto(file))
      onChange([...photos, ...prepared])
    } catch (photoError) {
      setError(photoError.message)
    } finally {
      setProcessing(false)
      onProcessingChange?.(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function removePhoto(index) {
    onChange(photos.filter((_, photoIndex) => photoIndex !== index))
    setError('')
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <PhotoPreview key={`${photo.name}-${index}`} file={photo} onRemove={() => removePhoto(index)} />
        ))}
        {photos.length < MAX_PHOTOS && (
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
        onChange={(event) => addFiles(event.target.files ?? [])}
        disabled={disabled || processing}
      />
      <p className="text-xs text-muted-foreground">Optional. Up to 3 photos; each is resized to fit the 1 MB limit.</p>
      {(error || processing) && (
        <p className={error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'} role={error ? 'alert' : 'status'}>
          {error || 'Preparing photos…'}
        </p>
      )}
    </div>
  )
}

function PhotoPreview({ file, onRemove }) {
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
