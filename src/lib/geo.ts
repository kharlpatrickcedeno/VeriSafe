const EARTH_RADIUS_M = 6_371_000

const toRad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance between two points, in meters (haversine formula). */
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))
}

/** Moves a point by the given meters north and east. Used to place seed data. */
export function offsetMeters(lat: number, lng: number, north: number, east: number): [number, number] {
  const dLat = north / 111_320
  const dLng = east / (111_320 * Math.cos(toRad(lat)))
  return [lat + dLat, lng + dLng]
}
