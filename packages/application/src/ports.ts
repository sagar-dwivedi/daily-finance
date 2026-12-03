import type {
  Account,
  AccountId,
  Category,
  CategoryId,
  CategoryType,
  Transaction,
  TransactionId,
} from '@daily-finance/domain'

// Ports describe what the use cases need. They expose domain objects and
// plain query parameters only, never database rows or ORM types.

export interface AccountRepository {
  findById(id: AccountId): Promise<Account | undefined>
  /** Order is unspecified. */
  list(): Promise<Account[]>
  /** Insert or update by id. */
  save(account: Account): Promise<void>
}

export type CategoryFilter = Readonly<{
  type?: CategoryType
  /** Default false: archived categories are left out. */
  includeArchived?: boolean
}>

export interface CategoryRepository {
  findById(id: CategoryId): Promise<Category | undefined>
  /**
   * Case-insensitive match within one type. Pass an already-normalized name
   * (e.g. `Category.create(...).name`).
   */
  findByName(type: CategoryType, name: string): Promise<Category | undefined>
  /** Order is unspecified. */
  list(filter?: CategoryFilter): Promise<Category[]>
  /** Insert or update by id. */
  save(category: Category): Promise<void>
}

export type TransactionFilter = Readonly<{
  /** Matches any transaction touching the account (account, from or to). */
  accountId?: AccountId
  categoryId?: CategoryId
  /** `occurredAt` lower bound, inclusive. */
  from?: Temporal.Instant
  /** `occurredAt` upper bound, exclusive. */
  to?: Temporal.Instant
  /** Default false: soft-deleted transactions are left out. */
  includeDeleted?: boolean
}>

export interface TransactionRepository {
  /** Includes soft-deleted transactions. */
  findById(id: TransactionId): Promise<Transaction | undefined>
  /**
   * Newest first: `occurredAt` desc, then `createdAt` desc, then `id` asc.
   */
  list(filter?: TransactionFilter): Promise<Transaction[]>
  /** Insert or update by id. */
  save(transaction: Transaction): Promise<void>
}

export interface Clock {
  now(): Temporal.Instant
}

export interface IdGenerator {
  next(): string
}

/** Everything a use case may touch. Use cases never read the clock or make ids themselves. */
export type Deps = Readonly<{
  accounts: AccountRepository
  categories: CategoryRepository
  transactions: TransactionRepository
  clock: Clock
  ids: IdGenerator
}>
