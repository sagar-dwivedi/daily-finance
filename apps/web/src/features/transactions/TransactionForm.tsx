import { useNavigate, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'

import { parseRupees } from '#/lib/money'

import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from './server'
import { Field, inputClass } from './TransactionsView'
import type { FormOptions, NewTransaction, TransactionDraft } from './types'

type Props =
  | { mode: 'create'; options: FormOptions; initial?: undefined }
  | { mode: 'edit'; options: FormOptions; initial: TransactionDraft }

export function TransactionForm(props: Props) {
  const { options } = props
  const initial = props.initial
  const router = useRouter()
  const navigate = useNavigate()
  const create = useServerFn(createTransaction)
  const update = useServerFn(updateTransaction)
  const remove = useServerFn(deleteTransaction)

  const [draft, setDraft] = useState<NewTransaction>(
    initial ?? {
      kind: 'expense',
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
  const [confirmDelete, setConfirmDelete] = useState(false)

  const locked = initial?.deleted === true
  const set = (patch: Partial<NewTransaction>) =>
    setDraft((current) => ({ ...current, ...patch }))

  // Only categories of the matching type; keep the current one even if archived.
  const categories = options.categories.filter(
    (c) => c.type === draft.kind && (!c.archived || c.id === draft.categoryId),
  )

  async function save(event: React.FormEvent) {
    event.preventDefault()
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
      await router.invalidate()
      await navigate({ to: '/transactions' })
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
      await router.invalidate()
      await navigate({ to: '/transactions' })
    } catch (err) {
      setError(messageOf(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">
        {props.mode === 'create' ? 'New transaction' : 'Edit transaction'}
      </h1>

      {locked ? (
        <output className="block rounded-lg bg-slate-100 p-3 text-slate-600">
          This transaction was deleted and can't be changed.
        </output>
      ) : null}

      {props.mode === 'create' ? (
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="mb-2 text-sm font-medium text-slate-600">
            Type
          </legend>
          {(['expense', 'income', 'transfer'] as const).map((kind) => (
            <label
              key={kind}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm capitalize ${
                draft.kind === kind
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 text-slate-700'
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={kind}
                checked={draft.kind === kind}
                onChange={() => set({ kind, categoryId: '' })}
                className="sr-only"
              />
              {kind}
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="text-sm text-slate-500">
          Type: <span className="font-medium capitalize">{draft.kind}</span>
        </p>
      )}

      <Field label="Amount (₹)">
        <input
          className={inputClass}
          inputMode="decimal"
          placeholder="0.00"
          value={draft.amount}
          disabled={locked}
          onChange={(e) => set({ amount: e.target.value })}
          required
        />
      </Field>

      <Field label="Date">
        <input
          type="date"
          className={inputClass}
          value={draft.date}
          disabled={locked}
          onChange={(e) => set({ date: e.target.value })}
          required
        />
      </Field>

      {draft.kind === 'transfer' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From">
            <AccountSelect
              value={draft.fromAccountId}
              options={options}
              disabled={locked}
              onChange={(fromAccountId) => set({ fromAccountId })}
            />
          </Field>
          <Field label="To">
            <AccountSelect
              value={draft.toAccountId}
              options={options}
              disabled={locked}
              onChange={(toAccountId) => set({ toAccountId })}
            />
          </Field>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Account">
            <AccountSelect
              value={draft.accountId}
              options={options}
              disabled={locked}
              onChange={(accountId) => set({ accountId })}
            />
          </Field>
          <Field label="Category">
            <select
              className={inputClass}
              value={draft.categoryId}
              disabled={locked}
              onChange={(e) => set({ categoryId: e.target.value })}
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.archived ? ' (archived)' : ''}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}

      <Field label="Description">
        <input
          className={inputClass}
          maxLength={500}
          value={draft.description}
          disabled={locked}
          onChange={(e) => set({ description: e.target.value })}
        />
      </Field>

      {error ? (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {props.mode === 'edit' && !locked ? (
          confirmDelete ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-600">Delete this transaction?</span>
              <button
                type="button"
                onClick={() => void destroy()}
                disabled={saving}
                className="rounded-lg bg-rose-600 px-3 py-2 font-medium text-white disabled:opacity-50"
              >
                Yes, delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Keep it
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              Delete
            </button>
          )
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={saving || locked}
          className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving
            ? 'Saving…'
            : props.mode === 'create'
              ? 'Record'
              : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

function AccountSelect({
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  value: string
  options: FormOptions
  disabled: boolean
  onChange: (id: string) => void
}>) {
  return (
    <select
      className={inputClass}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      required
    >
      <option value="" disabled>
        Choose an account
      </option>
      {options.accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
          {a.archived ? ' (archived)' : ''}
        </option>
      ))}
    </select>
  )
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}
