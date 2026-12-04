import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@ui-sdk/react/alert-dialog'
import { Button } from '@ui-sdk/react/button'
import { DateInput } from '@ui-sdk/react/date-input'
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
import { toast } from '@ui-sdk/react/toast'
import { type SyntheticEvent, useRef, useState } from 'react'

import { AmountInput } from '#/components/form/AmountInput'
import { PageHeader } from '#/components/layout/PageHeader'
import { parseRupees } from '#/lib/money'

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
  // Set by the "add another" button just before it submits the form.
  const addAnother = useRef(false)
  const form = useRef<HTMLFormElement>(null)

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
    try {
      parseRupees(draft.amount) // reject bad amounts before the round trip
      if (props.mode === 'create') {
        await create({ data: draft })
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
      await router.invalidate({ sync: true })
      toast.success(
        props.mode === 'create' ? 'Transaction recorded' : 'Changes saved',
      )
      if (again) {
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
      await navigate({ to: '/transactions', replace: true })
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
      toast.success('Transaction deleted')
      await navigate({ to: '/transactions', replace: true })
    } catch (err) {
      setError(messageOf(err))
      setSaving(false)
    }
  }

  return (
    <form ref={form} onSubmit={save} className="mx-auto max-w-xl space-y-6">
      <Link
        to="/transactions"
        className="inline-block text-sm text-subtle no-underline transition-colors hover:text-ink"
      >
        ← Transactions
      </Link>
      <PageHeader
        title={props.mode === 'create' ? 'New transaction' : 'Edit transaction'}
      />

      <div className="space-y-6 panel p-6">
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
            <SegmentedControlItem value="expense">Expense</SegmentedControlItem>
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
            className="w-full"
            value={draft.date || null}
            onValueChange={(value) => set({ date: value ?? '' })}
            disabled={locked}
            required
          />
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
          <p role="alert" className="rounded-lg bg-danger-soft p-3 text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {props.mode === 'edit' && !locked ? (
            <AlertDialog>
              <AlertDialogTrigger>Delete</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
                <AlertDialogDescription>
                  It stops counting toward balances. You can't undo this here.
                </AlertDialogDescription>
                <AlertDialogClose>Keep it</AlertDialogClose>
                <AlertDialogClose
                  data-variant="destructive"
                  value="confirm"
                  onClick={() => void destroy()}
                >
                  Delete
                </AlertDialogClose>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <span />
          )}

          <div className="ml-auto flex items-center gap-2">
            <Button onClick={() => void navigate({ to: '/transactions' })}>
              Cancel
            </Button>
            {props.mode === 'create' ? (
              <Button
                type="submit"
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
