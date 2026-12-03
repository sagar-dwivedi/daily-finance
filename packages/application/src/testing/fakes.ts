import { DomainError } from '@daily-finance/domain'

import { ApplicationError } from '../errors'
import type { Clock, Deps, IdGenerator } from '../ports'
import { createInMemoryRepositories } from './in-memory'

export type TestClock = Clock & { set(instant: Temporal.Instant): void }

export function createTestClock(start: string): TestClock {
  let current = Temporal.Instant.from(start)
  return {
    now: () => current,
    set: (instant) => {
      current = instant
    },
  }
}

export function createSequentialIds(prefix = 'id'): IdGenerator {
  let n = 0
  return { next: () => `${prefix}-${++n}` }
}

/** In-memory repositories, a controllable clock, and predictable ids. */
export function createTestDeps(
  start = '2026-01-10T10:00:00Z',
): Deps & { clock: TestClock } {
  return {
    ...createInMemoryRepositories(),
    clock: createTestClock(start),
    ids: createSequentialIds(),
  }
}

/** Resolves to the error code a promise rejects with, or 'NONE' / 'OTHER'. */
export async function errorCodeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (e) {
    return e instanceof DomainError || e instanceof ApplicationError
      ? e.code
      : 'OTHER'
  }
  return 'NONE'
}
