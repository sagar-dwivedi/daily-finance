// Pure checks for data arriving at server functions from the browser. They run
// before any API call and throw InvalidInput with a readable message, so bad
// input never reaches the API.

export class InvalidInput extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidInput'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new InvalidInput('Expected an object')
  return value
}

/** Text that must be present and non-blank after trimming. */
export function requiredText(
  value: unknown,
  field: string,
  max: number,
): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InvalidInput(`${field} is required`)
  }
  if (value.length > max) throw new InvalidInput(`${field} is too long`)
  return value
}

/** Text that may be empty; missing values become ''. */
export function optionalText(
  value: unknown,
  field: string,
  max: number,
): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new InvalidInput(`${field} must be text`)
  if (value.length > max) throw new InvalidInput(`${field} is too long`)
  return value
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

function checkDay(value: string, field: string): string {
  const match = DAY.exec(value)
  const month = match ? Number(match[2]) : 0
  const day = match ? Number(match[3]) : 0
  if (!match || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new InvalidInput(`${field} must be a date like 2026-01-31`)
  }
  return value
}

export function requiredDay(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new InvalidInput(`${field} is required`)
  return checkDay(value, field)
}

/** A date, or '' / missing for "not set". */
export function optionalDay(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string')
    throw new InvalidInput(`${field} must be a date`)
  return checkDay(value, field)
}

const RUPEES = /^-?\d{1,12}(\.\d{1,2})?$/

/** Rupees as typed: "250", "250.5", "-1500". Blank is allowed when `optional`. */
export function rupees(
  value: unknown,
  field: string,
  optional = false,
): string {
  if (value === undefined || value === null || value === '') {
    if (optional) return ''
    throw new InvalidInput(`${field} is required`)
  }
  if (typeof value !== 'string' || !RUPEES.test(value.trim())) {
    throw new InvalidInput(`${field} must be an amount such as 250.50`)
  }
  return value.trim()
}

const KINDS = ['income', 'expense', 'transfer'] as const
export type Kind = (typeof KINDS)[number]

export function kindOf(value: unknown): Kind {
  const found = KINDS.find((kind) => kind === value)
  if (!found) throw new InvalidInput('Type must be income, expense or transfer')
  return found
}

/** A type filter: missing, blank or "all" mean no filter. */
export function optionalKind(value: unknown): Kind | undefined {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    value === 'all'
  ) {
    return undefined
  }
  return kindOf(value)
}

/** A page number from the URL: whole numbers above 1, else undefined (the first page). */
export function pageNumber(value: unknown): number | undefined {
  const page = Math.trunc(Number(value))
  return page > 1 ? page : undefined
}
