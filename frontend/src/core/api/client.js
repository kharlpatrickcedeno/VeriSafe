// Owner: Common
import { getSessions, surfaceFromPath } from '@/core/session/session'

export class ApiRequestError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/**
 * fetch() for the backend: adds JSON headers and, for legacy feature-only runs,
 * the surface's X-User-Id. Account-enabled requests use the server session cookie.
 * Throws ApiRequestError with the backend's message on any non-2xx response.
 * Extra options: json (sent as the JSON body), body (raw, e.g. FormData), and
 * surface (whose X-User-Id to send; defaults to /app or /console from the URL).
 */
export async function apiFetch(path, options = {}) {
  const { json, surface, headers: extraHeaders, body, ...init } = options
  const headers = new Headers(extraHeaders)
  headers.set('Accept', 'application/json')
  if (json !== undefined) headers.set('Content-Type', 'application/json')

  const userId = getSessions()[surface ?? surfaceFromPath()]
  if (userId != null) headers.set('X-User-Id', String(userId))

  let response
  try {
    response = await fetch(path, { ...init, headers, body: json !== undefined ? JSON.stringify(json) : body })
  } catch {
    throw new ApiRequestError(0, 'Cannot reach the server.')
  }

  if (!response.ok) throw await toApiRequestError(response)

  const text = await response.text()
  return text ? JSON.parse(text) : undefined
}

// Error body from the backend's GlobalExceptionHandler: { status, message, fieldErrors, timestamp }.
async function toApiRequestError(response) {
  const body = await response.json().catch(() => null)
  if (body && typeof body.message === 'string') {
    return new ApiRequestError(response.status, body.message, body.fieldErrors ?? {})
  }
  // Not our JSON: almost always Vite's proxy failing because the backend isn't running.
  return new ApiRequestError(
    response.status,
    response.status >= 500 ? 'Not reachable. Is the backend running on port 8080?' : response.statusText,
  )
}
