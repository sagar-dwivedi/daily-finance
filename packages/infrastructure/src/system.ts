import type { Clock, IdGenerator } from '@daily-finance/application'

export const systemClock: Clock = {
  now: () => Temporal.Now.instant(),
}

export const randomIds: IdGenerator = {
  next: () => crypto.randomUUID(),
}
