// Owner: Hermosada
import { useRef, useState } from 'react'
import { PhotoPickerControls } from './PhotoPickerControls'
import { PhotoPreview } from './PhotoPreview'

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
      <PhotoPickerControls
        inputRef={inputRef}
        showAddButton={photos.length < MAX_PHOTOS}
        disabled={disabled}
        processing={processing}
        error={error}
        onFilesSelected={addFiles}
      >
        {photos.map((photo, index) => (
          <PhotoPreview key={`${photo.name}-${index}`} file={photo} onRemove={() => removePhoto(index)} />
        ))}
      </PhotoPickerControls>
    </div>
  )
}
