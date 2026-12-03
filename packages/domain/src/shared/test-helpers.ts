import { DomainError } from './errors'

/** Runs `fn` and returns the `DomainError` code it throws, or 'NONE' / 'OTHER'. */
export function errorCode(fn: () => unknown): string {
  try {
    fn()
  } catch (e) {
    return e instanceof DomainError ? e.code : 'OTHER'
  }
  return 'NONE'
}
