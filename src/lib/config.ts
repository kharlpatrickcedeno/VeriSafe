// Stand-ins for settings an admin module would manage. The admin module is out of scope.

/** Reports closer than this count as corroborating each other. */
export const CORROBORATION_RADIUS_M = 100
/** ...and only if they were created within this many minutes of each other. */
export const CORROBORATION_WINDOW_MIN = 30
/** A new report with at least this many matches moves to Pending Review. */
export const MIN_MATCHING_REPORTS = 2

/**
 * CIT-U main campus, N. Bacalso Ave, Cebu City. [lat, lng]
 * Center of the campus bounding box in OpenStreetMap (way "Cebu Institute of Technology - University").
 */
export const CAMPUS_CENTER: [number, number] = [10.29578, 123.88046]
/** GPS fixes farther than this from CAMPUS_CENTER are treated as off campus. */
export const ON_CAMPUS_RADIUS_M = 800

/** Alerts newer than this show on the user's incident map. */
export const ALERT_ACTIVE_HOURS = 24
