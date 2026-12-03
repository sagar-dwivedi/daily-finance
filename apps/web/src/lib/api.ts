// Server-side only: called from server functions, never from components.
// The API is private to the server, so the browser never receives its URL.

const baseUrl = process.env.API_URL ?? 'http://127.0.0.1:3001'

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

export async function apiGet<T>(path: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(new URL(path, baseUrl))
  } catch {
    throw new ApiError(
      503,
      'UNAVAILABLE',
      'The finance service is not reachable',
    )
  }

  if (!response.ok) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the API always answers errors with this shape
    const body = (await response.json().catch(() => undefined)) as
      | ErrorBody
      | undefined
    throw new ApiError(
      response.status,
      body?.error.code ?? 'UNKNOWN',
      body?.error.message ?? response.statusText,
    )
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the caller names the contract type it expects
  return (await response.json()) as T
}
