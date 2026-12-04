import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@ui-sdk/react/button'
import { DateInput } from '@ui-sdk/react/date-input'
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { type SyntheticEvent, useEffect, useRef, useState } from 'react'

import { AmountInput } from '#/components/form/AmountInput'
import { PageHeader } from '#/components/layout/PageHeader'
import { shiftDay } from '#/lib/day'
import { LOCALE } from '#/lib/format'
import { parseRupees } from '#/lib/money'
import { newId } from '#/lib/new-id'
import { notify } from '#/lib/notify'
import { enqueue, isNetworkError } from '#/lib/outbox'

import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from './server'
import type {
  FormAccount,
  FormCategory,
  FormOptions,
  NewTransaction,
  TransactionDraft,
  TxKind,
} from './types'

/** Stands in for "no category" in a Select, since an empty value isn't an option. */
const NO_CATEGORY = 'none'

type Props =
  | {
      mode: 'create'
      options: FormOptions
      initial?: undefined
      initialKind?: TxKind
    }
  | { mode: 'edit'; options: FormOptions; initial: TransactionDraft }

export function TransactionForm(props: Props) {
  const { options, initial } = props
  const router = useRouter()
  const navigate = useNavigate()
  const create = useServerFn(createTransaction)
  const update = useServerFn(updateTransaction)
  const remove = useServerFn(deleteTransaction)

  const [draft, setDraft] = useState<NewTransaction>(
    initial ?? {
      kind:
        props.mode === 'create' ? (props.initialKind ?? 'expense') : 'expense',
      amount: '',
      date: options.today,
      description: '',
      accountId: options.accounts.find((a) => !a.archived)?.id ?? '',
      categoryId: '',
      fromAccountId: '',
      toAccountId: '',
    },
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // Outside the form: a dialog inside it would share its fields and Enter key.
  const [deleteDialog] = useState(() => createDialogController())
  // One id per entry, kept across retries and replaced after each save, so the
  // laptop records a resent entry once.
  const entryId = useRef(newId())
  // Set by the "add another" button just before it submits the form.
  const addAnother = useRef(false)
  const form = useRef<HTMLFormElement>(null)

  // A new transaction starts with the amount, as that is what you have in hand.
  useEffect(() => {
    if (props.mode === 'create') {
      form.current
        ?.querySelector<HTMLInputElement>('[data-slot="number-input-control"]')
        ?.focus()
    }
  }, [props.mode])

  const locked = initial?.deleted === true
  const set = (patch: Partial<NewTransaction>) =>
    setDraft((current) => ({ ...current, ...patch }))

  // Categories of the matching type; keep the current one even if archived.
  const categories = options.categories.filter(
    (c) => c.type === draft.kind && (!c.archived || c.id === draft.categoryId),
  )

  async function save(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    const again = addAnother.current
    addAnother.current = false
    if (saving) return
    setError(null)
    setSaving(true)
    // True when the laptop couldn't be reached and the entry waits on this phone.
    let queued = false
    try {
      parseRupees(draft.amount) // reject bad amounts before the round trip
      if (props.mode === 'create') {
        const entry = { ...draft, id: entryId.current }
        try {
          // A laptop that isn't answering shouldn't leave the phone waiting.
          await create({ data: entry, signal: AbortSignal.timeout(8000) })
        } catch (err) {
          if (!isNetworkError(err)) throw err
          enqueue(entry)
          queued = true
        }
        entryId.current = newId()
      } else {
        await update({
          data: {
            id: props.initial.id,
            kind: draft.kind,
            amount: draft.amount,
            date: draft.date,
            description: draft.description,
            categoryId: draft.categoryId,
          },
        })
      }
      // Balances on the dashboard and the list both come from loaders.
      if (!queued) await router.invalidate({ sync: true })
      const saved = queued
        ? 'Saved on this phone. It will sync when the laptop is back.'
        : props.mode === 'create'
          ? 'Transaction recorded'
          : 'Changes saved'
      // Offline there is no list to go back to, so stay and start the next one.
      if (again || queued) {
        notify(saved)
        // Keep type, date and account: entries usually come in batches.
        set({ amount: '', description: '' })
        setSaving(false)
        form.current
          ?.querySelector<HTMLInputElement>(
            '[data-slot="number-input-control"]',
          )
          ?.focus()
        return
      }
      // Leave first: moving to a page clears any toast, so this one comes after.
      await navigate({ to: '/transactions', replace: true })
      notify(saved)
    } catch (err) {
      setError(messageOf(err))
      setSaving(false)
    }
  }

  async function destroy() {
    if (!initial) return
    setError(null)
    setSaving(true)
    try {
      await remove({ data: { id: initial.id } })
      await router.invalidate({ sync: true })
      await navigate({ to: '/transactions', replace: true })
      notify('Transaction deleted')
    } catch (err) {
      setError(messageOf(err))
      setSaving(false)
    }
  }

  return (
    <>
      <form
        ref={form}
        onSubmit={save}
        className="touch-form mx-auto max-w-xl space-y-6 max-sm:mb-[calc(env(safe-area-inset-bottom)-3rem)]"
      >
        <Link
          to="/transactions"
          className="inline-block text-sm text-subtle no-underline transition-colors hover:text-ink"
        >
          ← Transactions
        </Link>
        <PageHeader
          title={
            props.mode === 'create' ? 'New transaction' : 'Edit transaction'
          }
        />

        <div className="space-y-6 sm:panel sm:p-6">
          {locked ? (
            <output className="block rounded-lg bg-muted p-3 text-subtle">
              This transaction was deleted and can't be changed.
            </output>
          ) : null}

          <Field name="kind">
            <FieldLabel>Type</FieldLabel>
            <SegmentedControl
              aria-label="Type"
              value={draft.kind}
              disabled={props.mode === 'edit' || locked}
              onValueChange={(value) => {
                if (value !== null && isKind(value))
                  set({ kind: value, categoryId: '' })
              }}
            >
              <SegmentedControlIndicator />
              <SegmentedControlItem value="expense">
                Expense
              </SegmentedControlItem>
              <SegmentedControlItem value="income">Income</SegmentedControlItem>
              <SegmentedControlItem value="transfer">
                Transfer
              </SegmentedControlItem>
            </SegmentedControl>
          </Field>

          <Field name="amount">
            <FieldLabel>Amount (₹)</FieldLabel>
            <AmountInput
              value={draft.amount === '' ? null : Number(draft.amount)}
              onValueChange={(value) =>
                set({ amount: value === null ? '' : value.toFixed(2) })
              }
              min={0}
              disabled={locked}
            />
            <FieldError />
          </Field>

          <Field name="date">
            <FieldLabel>Date</FieldLabel>
            <DateInput
              locale={LOCALE}
              className="w-full"
              value={draft.date || null}
              onValueChange={(value) => set({ date: value ?? '' })}
              disabled={locked}
              required
            />
            <div className="flex gap-2 pt-1">
              {(
                [
                  ['Today', options.today],
                  ['Yesterday', shiftDay(options.today, -1)],
                ] as const
              ).map(([label, day]) => (
                <Button
                  key={label}
                  type="button"
                  disabled={locked}
                  aria-pressed={draft.date === day}
                  className="h-8 px-3 text-xs aria-pressed:border-ink aria-pressed:bg-muted"
                  onClick={() => set({ date: day })}
                >
                  {label}
                </Button>
              ))}
            </div>
            <FieldError />
          </Field>

          {draft.kind === 'transfer' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <AccountField
                label="From"
                name="fromAccount"
                value={draft.fromAccountId}
                accounts={options.accounts}
                disabled={locked}
                onChange={(fromAccountId) => set({ fromAccountId })}
              />
              <AccountField
                label="To"
                name="toAccount"
                value={draft.toAccountId}
                accounts={options.accounts}
                disabled={locked}
                onChange={(toAccountId) => set({ toAccountId })}
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <AccountField
                label="Account"
                name="account"
                value={draft.accountId}
                accounts={options.accounts}
                disabled={locked}
                onChange={(accountId) => set({ accountId })}
              />
              <CategoryField
                categories={categories}
                value={draft.categoryId}
                disabled={locked}
                onChange={(categoryId) => set({ categoryId })}
              />
            </div>
          )}

          <Field name="description">
            <FieldLabel>Description</FieldLabel>
            <Input
              value={draft.description}
              onValueChange={(description) => set({ description })}
              disabled={locked}
              maxLength={500}
            />
            <FieldDescription>Optional.</FieldDescription>
          </Field>

          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-danger-soft p-3 text-danger"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-20 max-sm:flex-nowrap max-sm:border-t max-sm:border-line max-sm:bg-surface/95 max-sm:px-4 max-sm:pt-3 max-sm:pb-[calc(env(safe-area-inset-bottom)+0.75rem)] max-sm:backdrop-blur">
            {props.mode === 'edit' && !locked ? (
              <Button
                type="button"
                className="max-sm:h-11"
                onClick={() => void deleteDialog.open()}
              >
                Delete
              </Button>
            ) : null}

            <div className="ml-auto flex items-center gap-2 max-sm:flex-1">
              <Button
                className="max-sm:hidden"
                onClick={() => void navigate({ to: '/transactions' })}
              >
                Cancel
              </Button>
              {props.mode === 'create' ? (
                <Button
                  type="submit"
                  className="max-sm:h-11 max-sm:flex-1"
                  data-pending={saving || undefined}
                  onClick={() => {
                    addAnother.current = true
                  }}
                >
                  Record & add another
                </Button>
              ) : null}
              <Button
                type="submit"
                className="max-sm:h-11 max-sm:flex-1"
                data-variant="solid"
                data-pending={saving || undefined}
                disabled={locked}
              >
                {props.mode === 'create' ? 'Record' : 'Save changes'}
              </Button>
            </div>
          </div>
        </div>
      </form>
      {props.mode === 'edit' && !locked ? (
        <Dialog presentation="auto" controller={deleteDialog}>
          <DialogBackdrop />
          <DialogContent className="items-center pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center">
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-danger-soft text-danger"
            >
              <TrashIcon />
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle className="text-lg">
                Delete this transaction?
              </DialogTitle>
              <DialogDescription>
                It stops counting toward balances. You can't undo this here.
              </DialogDescription>
            </div>
            <div className="flex w-full flex-col gap-2">
              <DialogClose
                data-variant="destructive"
                value="confirm"
                className="h-11"
                onClick={() => void destroy()}
              >
                Delete
              </DialogClose>
              <DialogClose className="h-11">Keep it</DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}

function AccountField({
  label,
  name,
  value,
  accounts,
  disabled,
  onChange,
}: Readonly<{
  label: string
  name: string
  value: string
  accounts: FormAccount[]
  disabled: boolean
  onChange: (id: string) => void
}>) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <Select
        value={value || null}
        onValueChange={(next) => onChange(next ?? '')}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder="Choose an account" />
        </SelectTrigger>
        <SelectContent>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={account.id}>
              {account.name}
              {account.archived ? ' (archived)' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function CategoryField({
  categories,
  value,
  disabled,
  onChange,
}: Readonly<{
  categories: FormCategory[]
  value: string
  disabled: boolean
  onChange: (id: string) => void
}>) {
  return (
    <Field name="category">
      <FieldLabel>Category</FieldLabel>
      <Select
        value={value || NO_CATEGORY}
        onValueChange={(next) =>
          onChange(next === null || next === NO_CATEGORY ? '' : next)
        }
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CATEGORY}>No category</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
              {category.archived ? ' (archived)' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {categories.length === 0 ? (
        <FieldDescription>
          None yet.{' '}
          <Link to="/categories" className="underline underline-offset-2">
            Add one
          </Link>
        </FieldDescription>
      ) : null}
    </Field>
  )
}

function isKind(value: string): value is TxKind {
  return value === 'income' || value === 'expense' || value === 'transfer'
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
    </svg>
  )
}
