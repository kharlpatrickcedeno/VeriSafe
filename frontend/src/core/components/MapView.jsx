// Owner: Common
import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
import { useEffect, useMemo } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { cn } from '@/lib/utils'

// Leaflet looks for its marker images relative to its CSS, which breaks under Vite.
// Point it at the bundled image URLs instead.
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })

/** Re-centers the map when the center or zoom changes (not on every render). */
function Recenter({ center: [lat, lng], zoom }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], zoom)
  }, [map, lat, lng, zoom])
  return null
}

function DraggablePin({ position, onMove }) {
  const handlers = useMemo(
    () => ({
      dragend: (event) => {
        const { lat, lng } = event.target.getLatLng()
        onMove([lat, lng])
      },
    }),
    [onMove],
  )
  return <Marker position={position} draggable eventHandlers={handlers} />
}

/**
 * Positions are [lat, lng]. markers: [{ id, position, popup?, secondary? }]; secondary markers render as
 * small gray dots, e.g. corroborating reports. circles: [{ id, center, radius, color }].
 * pin: { position, onMove } adds one draggable pin, used to pick a location.
 * label: accessible description of what the map shows.
 */
export function MapView({ center, zoom = 17, markers = [], circles = [], pin, label, className }) {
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
