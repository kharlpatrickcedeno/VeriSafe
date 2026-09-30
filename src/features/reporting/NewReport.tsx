import { format } from 'date-fns'
import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { MapView, type LatLng } from '@/components/MapView'
import { PhoneHeader } from '@/components/PhoneFrame'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { CAMPUS_CENTER, ON_CAMPUS_RADIUS_M } from '@/lib/config'
import { distanceMeters } from '@/lib/geo'
import type { SubmitReportErrors } from '@/lib/logic'
import { DEMO_USER_ID } from '@/lib/seed'
import { useStore } from '@/lib/store'
import { downscaleImage } from './photos'

const MAX_PHOTOS = 3
const toLocalInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm")

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  )
}

export function NewReport() {
  const navigate = useNavigate()
  const categories = useStore((s) => s.categories)
  const submitReport = useStore((s) => s.submitReport)

  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [occurredAt, setOccurredAt] = useState(() => toLocalInput(new Date()))
  const [photos, setPhotos] = useState<string[]>([])
  const [mapCenter, setMapCenter] = useState<LatLng>(CAMPUS_CENTER)
  const [pin, setPin] = useState<LatLng>(CAMPUS_CENTER)
  const [showDragHint, setShowDragHint] = useState(() => !('geolocation' in navigator))
  const [anonymous, setAnonymous] = useState(false)
  const [errors, setErrors] = useState<SubmitReportErrors>({})

  const categoryRef = useRef<HTMLButtonElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const locationRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Try GPS once. Fall back to campus center if denied, unavailable, or off campus.
  useEffect(() => {
    if (!('geolocation' in navigator)) return
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here: LatLng = [coords.latitude, coords.longitude]
        if (distanceMeters(...here, ...CAMPUS_CENTER) <= ON_CAMPUS_RADIUS_M) {
          setPin(here)
          setMapCenter(here)
        } else {
          setShowDragHint(true)
        }
      },
      () => setShowDragHint(true),
      { timeout: 8000, maximumAge: 60_000 },
    )
  }, [])

  const movePin = useCallback((position: LatLng) => setPin(position), [])

  async function addPhotos(files: FileList | null) {
    if (!files) return
    const room = MAX_PHOTOS - photos.length
    const scaled = await Promise.all(Array.from(files).slice(0, room).map(downscaleImage))
    setPhotos((current) => [...current, ...scaled].slice(0, MAX_PHOTOS))
    if (fileRef.current) fileRef.current.value = ''
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const outcome = submitReport({
      user_id: DEMO_USER_ID,
      category_id: categoryId ? Number(categoryId) : null,
      description,
      latitude: pin[0],
      longitude: pin[1],
      anonymous_flag: anonymous,
      occurred_at: new Date(occurredAt).toISOString(),
      photos: photos.map((file_path) => ({ file_path, media_type: 'image/jpeg' })),
    })

    if (!outcome.ok) {
      setErrors(outcome.errors)
      if (outcome.errors.category_id) categoryRef.current?.focus()
      else if (outcome.errors.description) descriptionRef.current?.focus()
      else if (outcome.errors.location) locationRef.current?.focus()
      return
    }
    navigate(`/app/report/submitted/${outcome.result.report_id}`)
  }

  return (
    <>
      <PhoneHeader title="New report" />
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="category">Category</Label>
          <Select
            value={categoryId}
            onValueChange={(value) => {
              setCategoryId(value)
              setErrors((e) => ({ ...e, category_id: undefined }))
            }}
          >
            <SelectTrigger
              id="category"
              ref={categoryRef}
              className="w-full"
              aria-invalid={!!errors.category_id}
              aria-describedby={errors.category_id ? 'category-error' : undefined}
            >
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.category_id} value={String(c.category_id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id="category-error" message={errors.category_id} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">What happened?</Label>
          <Textarea
            id="description"
            ref={descriptionRef}
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              if (errors.description) setErrors((er) => ({ ...er, description: undefined }))
            }}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? 'description-error' : undefined}
          />
          <FieldError id="description-error" message={errors.description} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="occurred-at">When did it happen?</Label>
          <Input
            id="occurred-at"
            type="datetime-local"
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="photos">Photos (optional, up to {MAX_PHOTOS})</Label>
          {photos.length > 0 && (
            <ul className="grid grid-cols-3 gap-2">
              {photos.map((src, i) => (
                <li key={i} className="relative">
                  <img src={src} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-md border object-cover" />
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="secondary"
                    className="absolute top-1 right-1"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <input
            id="photos"
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => void addPhotos(e.target.files)}
          />
          <Button
            type="button"
            variant="outline"
            className="self-start"
            disabled={photos.length >= MAX_PHOTOS}
            onClick={() => fileRef.current?.click()}
          >
            Add photo
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm leading-none font-medium" id="location-label">
            Location
          </span>
          {showDragHint && <p className="text-sm text-muted-foreground">Drag the pin to where it happened.</p>}
          <div
            ref={locationRef}
            tabIndex={-1}
            aria-labelledby="location-label"
            aria-describedby={errors.location ? 'location-error' : undefined}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MapView
              center={mapCenter}
              pin={{ position: pin, onMove: movePin }}
              label="Incident location. Drag the pin to adjust."
              className="h-56"
            />
          </div>
          <FieldError id="location-error" message={errors.location} />
        </div>

        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="anonymous">Report anonymously</Label>
            <p id="anonymous-help" className="text-sm text-muted-foreground">
              Security staff won't see your name.
            </p>
          </div>
          <Switch
            id="anonymous"
            checked={anonymous}
            onCheckedChange={setAnonymous}
            aria-describedby="anonymous-help"
          />
        </div>

        <Button type="submit" size="lg" className="w-full">
          Submit report
        </Button>
      </form>
    </>
  )
}
