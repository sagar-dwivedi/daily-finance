// Server-side only. Finance data is private to the user: never let a shared
// cache or the back-forward cache keep a copy of it.
// oxlint-disable-next-line import/no-unassigned-import -- side-effect import marks this file server-only
import '@tanstack/react-start/server-only'
import { setResponseHeader } from '@tanstack/react-start/server'

export const NO_STORE = 'private, no-store'

export function noStore(): void {
  setResponseHeader('Cache-Control', NO_STORE)
}
