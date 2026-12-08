// Owner: Hermosada
import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MapView } from '@/core/components/MapView'
import { ON_CAMPUS_RADIUS_M, CAMPUS_CENTER } from '@/core/config'
import { useReportCategories, useSubmitReport } from './api'
import { ReportPhotoPicker } from './components/ReportPhotoPicker'

function distanceMeters([lat1, lng1], [lat2, lng2]) {
  const radians = (degrees) => (degrees * Math.PI) / 180
  const earthRadius = 6_371_000
  const dLat = radians(lat2 - lat1)
  const dLng = radians(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function localDateTime() {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm")
}

export function NewReportPage() {
  const navigate = useNavigate()
  const categories = useReportCategories()
  const submitReport = useSubmitReport()
  const descriptionRef = useRef(null)
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [occurredAt, setOccurredAt] = useState(localDateTime)
  const [anonymousFlag, setAnonymousFlag] = useState(false)
  const [position, setPosition] = useState(CAMPUS_CENTER)
  const [photos, setPhotos] = useState([])
  const [photosProcessing, setPhotosProcessing] = useState(false)
  const [errors, setErrors] = useState({})
  const [locationMessage, setLocationMessage] = useState('Drag the pin to where it happened.')

  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const current = [coords.latitude, coords.longitude]
        if (distanceMeters(CAMPUS_CENTER, current) <= ON_CAMPUS_RADIUS_M) {
          setPosition(current)
          setLocationMessage('Location detected. Drag the pin to adjust it.')
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    )
  }, [])

  function validate() {
    const nextErrors = {}
    if (!categoryId) nextErrors.category = 'Choose an incident category.'
    if (description.trim().length < 10) nextErrors.description = 'Enter at least 10 characters.'
    if (description.trim().length > 1000) nextErrors.description = 'Description must be 1000 characters or fewer.'
    if (!occurredAt || Number.isNaN(new Date(occurredAt).getTime())) nextErrors.occurredAt = 'Choose when it happened.'
    if (distanceMeters(CAMPUS_CENTER, position) > ON_CAMPUS_RADIUS_M) {
      nextErrors.location = `Choose a location within ${ON_CAMPUS_RADIUS_M} m of campus.`
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.description) descriptionRef.current?.focus()
      else document.getElementById(Object.keys(nextErrors)[0])?.focus()
    }
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!validate() || submitReport.isPending) return
    setErrors({})
    submitReport.mutate(
      {
        report: {
          categoryId: Number(categoryId),
          description: description.trim(),
          latitude: position[0],
          longitude: position[1],
          anonymousFlag,
          occurredAt: `${occurredAt}:00`,
        },
        photos,
      },
      {
        onSuccess: (report) => navigate(`/app/report/submitted/${report.reportId}`, { state: { report } }),
        onError: (error) => {
          setErrors(error.fieldErrors ?? {})
          toast.error(error.message)
        },
      },
    )
  }

  const categoryError = errors.category ?? errors.categoryId
  const categoryList = categories.data ?? []

  return (
    <div className="flex flex-col gap-4 p-4 md:mx-auto md:w-full md:max-w-7xl md:gap-8 md:px-8 md:py-10 lg:px-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold md:text-3xl">Report an incident</h1>
        <p className="text-sm text-muted-foreground md:text-base">Share what happened so campus security can respond.</p>
      </header>

      {categories.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">Loading incident categories…</p>
      ) : categories.isError ? (
        <p className="text-sm text-destructive" role="alert">Couldn't load categories: {categories.error.message}</p>
      ) : categoryList.length === 0 ? (
        <p className="text-sm text-muted-foreground">No incident categories are available right now.</p>
      ) : (
        <form
          className="flex flex-col gap-5 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] md:items-start md:gap-x-8 md:gap-y-6 md:rounded-xl md:border md:bg-card md:p-8 md:shadow-sm"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="flex flex-col gap-5 md:col-start-1 md:row-start-1 md:gap-6">
            <Field label="Incident category" htmlFor="category" error={categoryError}>
              <Select value={categoryId} onValueChange={(value) => { setCategoryId(value); setErrors((previous) => ({ ...previous, category: undefined, categoryId: undefined })) }}>
                <SelectTrigger id="category" aria-invalid={Boolean(categoryError)} className="w-full">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryList.map((category) => (
                    <SelectItem key={category.categoryId} value={String(category.categoryId)}>{category.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="What happened?" htmlFor="description" error={errors.description}>
              <Textarea
                ref={descriptionRef}
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe what you saw or experienced."
                maxLength={1000}
                aria-invalid={Boolean(errors.description)}
                rows={4}
              />
              <span className="text-right text-xs text-muted-foreground">{description.length}/1000</span>
            </Field>

            <Field label="When did it happen?" htmlFor="occurredAt" error={errors.occurredAt}>
              <Input
                id="occurredAt"
                type="datetime-local"
                value={occurredAt}
                onChange={(event) => setOccurredAt(event.target.value)}
                aria-invalid={Boolean(errors.occurredAt)}
              />
            </Field>

            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-medium">Photos</h2>
              <ReportPhotoPicker
                photos={photos}
                onChange={setPhotos}
                onProcessingChange={setPhotosProcessing}
                disabled={submitReport.isPending}
              />
            </section>
          </div>

          <section id="location" tabIndex={-1} className="flex flex-col gap-2 outline-none md:col-start-2 md:row-start-1">
            <h2 className="text-sm font-medium">Where did it happen?</h2>
            <p className="text-sm text-muted-foreground">{locationMessage}</p>
            <MapView
              center={position}
              zoom={17}
              pin={{ position, onMove: setPosition }}
              label="Drag the map pin to the incident location"
              className="h-56 md:h-[28rem]"
            />
            <p className="text-xs text-muted-foreground">
              {position[0].toFixed(5)}, {position[1].toFixed(5)} · within {ON_CAMPUS_RADIUS_M} m of campus
            </p>
            {errors.location && <p className="text-sm text-destructive" role="alert">{errors.location}</p>}
          </section>

          <section className="flex items-start justify-between gap-4 rounded-md border p-3 md:col-span-2 md:row-start-2 md:items-center md:px-4 md:py-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="anonymousFlag" className="text-sm font-medium">Submit anonymously</label>
              <p className="text-xs text-muted-foreground">Security staff won't see your name.</p>
            </div>
            <Switch id="anonymousFlag" checked={anonymousFlag} onCheckedChange={setAnonymousFlag} />
          </section>

          <Button
            type="submit"
            className="w-full md:col-span-2 md:row-start-3 md:justify-self-end md:w-auto md:min-w-48"
            disabled={submitReport.isPending || photosProcessing || photos.length > 3}
          >
            {submitReport.isPending ? 'Submitting report…' : 'Submit report'}
          </Button>
          {submitReport.isError && <p className="text-sm text-destructive md:col-span-2 md:row-start-4" role="alert">{submitReport.error.message}</p>}
        </form>
      )}
    </div>
  )
}

function Field({ label, htmlFor, error, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </div>
  )
}
