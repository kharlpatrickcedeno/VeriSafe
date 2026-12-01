// Owner: Common
import { getSessions, surfaceFromPath, type Surface } from '@/core/session/session'

/** Error body sent by the backend's GlobalExceptionHandler. */
export interface ApiError {
  status: number
  message: string
  fieldErrors: Record<string, string>
  timestamp: string
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export type ApiFetchOptions = Omit<RequestInit, 'body'> & {
  /** Sent as a JSON body. */
  json?: unknown
  /** Raw body, e.g. FormData for file uploads. */
  body?: BodyInit
  /** Whose X-User-Id to send. Defaults to the surface in the URL (/console/... or /app/...). */
  surface?: Surface
}

/**
 * fetch() for the backend: adds JSON headers and the surface's X-User-Id,
 * and throws ApiRequestError with the backend's message on any non-2xx response.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { json, surface, headers: extraHeaders, body, ...init } = options
  const headers = new Headers(extraHeaders)
  headers.set('Accept', 'application/json')
  if (json !== undefined) headers.set('Content-Type', 'application/json')

  const userId = getSessions()[surface ?? surfaceFromPath()]
  if (userId != null) headers.set('X-User-Id', String(userId))

  let response: Response
  try {
    response = await fetch(path, { ...init, headers, body: json !== undefined ? JSON.stringify(json) : body })
  } catch {
    throw new ApiRequestError(0, 'Cannot reach the server.')
  }

  if (!response.ok) throw await toApiRequestError(response)

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

async function toApiRequestError(response: Response): Promise<ApiRequestError> {
  const body = (await response.json().catch(() => null)) as Partial<ApiError> | null
  if (body && typeof body.message === 'string') {
    return new ApiRequestError(response.status, body.message, body.fieldErrors ?? {})
  }
  // Not our JSON: almost always Vite's proxy failing because the backend isn't running.
  return new ApiRequestError(
    response.status,
    response.status >= 500 ? 'Not reachable. Is the backend running on port 8080?' : response.statusText,
  )
}
