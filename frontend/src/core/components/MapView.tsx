// Owner: Common
import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { useEffect, useMemo, type ReactNode } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { cn } from '@/lib/utils'

// Leaflet looks for its marker images relative to its CSS, which breaks under Vite.
// Point it at the bundled image URLs instead.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })

export type LatLng = [number, number]

export interface MapMarker {
  id: string | number
  position: LatLng
  popup?: ReactNode
  /** Secondary markers render as small gray dots, e.g. corroborating reports. */
  secondary?: boolean
}

export interface MapCircle {
  id: string | number
  center: LatLng
  radius: number
  color: string
}

interface MapViewProps {
  center: LatLng
  zoom?: number
  markers?: MapMarker[]
  circles?: MapCircle[]
  /** A single draggable pin, used to pick a location. */
  pin?: { position: LatLng; onMove: (position: LatLng) => void }
  /** Accessible description of what the map shows. */
  label: string
  className?: string
}

/** Re-centers the map when the center or zoom changes (not on every render). */
function Recenter({ center: [lat, lng], zoom }: { center: LatLng; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], zoom)
  }, [map, lat, lng, zoom])
  return null
}

function DraggablePin({ position, onMove }: { position: LatLng; onMove: (p: LatLng) => void }) {
  const handlers = useMemo(
    () => ({
      dragend: (event: L.LeafletEvent) => {
        const { lat, lng } = (event.target as L.Marker).getLatLng()
        onMove([lat, lng])
      },
    }),
    [onMove],
  )
  return <Marker position={position} draggable eventHandlers={handlers} />
}

export function MapView({ center, zoom = 17, markers = [], circles = [], pin, label, className }: MapViewProps) {
  return (
    // `isolate` keeps Leaflet's high z-index panes below dialogs and sticky bars.
    <div role="region" aria-label={label} className={cn('isolate overflow-hidden rounded-md border', className)}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={center} zoom={zoom} />
        {circles.map((c) => (
          <Circle
            key={c.id}
            center={c.center}
            radius={c.radius}
            pathOptions={{ color: c.color, fillColor: c.color, fillOpacity: 0.12, weight: 2 }}
          />
        ))}
        {markers.map((m) =>
          m.secondary ? (
            <CircleMarker
              key={m.id}
              center={m.position}
              radius={7}
              pathOptions={{ color: '#ffffff', fillColor: '#52525b', fillOpacity: 1, weight: 2 }}
            >
              {m.popup && <Popup>{m.popup}</Popup>}
            </CircleMarker>
          ) : (
            <Marker key={m.id} position={m.position}>
              {m.popup && <Popup>{m.popup}</Popup>}
            </Marker>
          ),
        )}
        {pin && <DraggablePin position={pin.position} onMove={pin.onMove} />}
      </MapContainer>
    </div>
  )
}
