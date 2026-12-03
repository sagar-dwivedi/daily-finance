// Server-side only: called from server functions, never from components.
// The API is private to the server, so the browser never receives its URL.
// oxlint-disable-next-line import/no-unassigned-import -- side-effect import marks this file server-only
import '@tanstack/react-start/server-only'

// Read per request, not at module load: env values are not reliably present
// before a request on every runtime.
function baseUrl(): string {
  return process.env.API_URL ?? 'http://127.0.0.1:3001'
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type ErrorBody = { error: { code: string; message: string } }
type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

async function apiRequest<T>(
  method: Method,
  path: string,
  body?: unknown,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(new URL(path, baseUrl()), {
      method,
      headers:
        body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      503,
      'UNAVAILABLE',
      'The finance service is not reachable',
    )
  }

  if (!response.ok) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the API always answers errors with this shape
    const failure = (await response.json().catch(() => undefined)) as
      | ErrorBody
      | undefined
    throw new ApiError(
      response.status,
      failure?.error.code ?? 'UNKNOWN',
      failure?.error.message ?? response.statusText,
    )
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the caller names the contract type it expects
  return (await response.json()) as T
}

export const apiGet = <T>(path: string) => apiRequest<T>('GET', path)
export const apiPost = <T>(path: string, body: unknown) =>
  apiRequest<T>('POST', path, body)
export const apiPatch = <T>(path: string, body: unknown) =>
  apiRequest<T>('PATCH', path, body)
export const apiDelete = <T>(path: string) => apiRequest<T>('DELETE', path)
