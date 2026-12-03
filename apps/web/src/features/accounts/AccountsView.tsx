import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@ui-sdk/react/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { useState } from 'react'

import { formatPaise } from '#/lib/format'
import { parseSignedRupees } from '#/lib/money'

import {
  archiveAccount,
  createAccount,
  unarchiveAccount,
  type AccountRow,
} from './server'

export function AccountsView({
  accounts,
}: Readonly<{ accounts: AccountRow[] }>) {
  const active = accounts.filter((a) => !a.archived)
  const archived = accounts.filter((a) => a.archived)
  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-2xl font-semibold">Accounts</h1>
      </header>

      <AccountForm />

      <section>
        <h2 className="mb-3 text-sm font-medium text-slate-500">Active</h2>
        {active.length === 0 ? (
          <p className="text-slate-500">No active accounts yet.</p>
        ) : (
          <AccountList accounts={active} />
        )}
      </section>

      {archived.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-medium text-slate-500">Archived</h2>
          <AccountList accounts={archived} />
        </section>
      ) : null}
    </div>
  )
}

function AccountList({ accounts }: Readonly<{ accounts: AccountRow[] }>) {
  return (
    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {accounts.map((account) => (
        <AccountItem key={account.id} account={account} />
      ))}
    </ul>
  )
}

function AccountItem({ account }: Readonly<{ account: AccountRow }>) {
  const router = useRouter()
  const archive = useServerFn(archiveAccount)
  const unarchive = useServerFn(unarchiveAccount)
  const [error, setError] = useState<string | null>(null)

  // Returning the promise keeps the button pending until the change lands.
  const toggle = () => {
    setError(null)
    const change = account.archived
      ? unarchive({ data: { id: account.id } })
      : archive({ data: { id: account.id } })
    return change
      .then(() => router.invalidate())
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      })
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div>
        <p className="font-medium">
          {account.name}
          {account.archived ? (
            <span className="ml-2 text-xs font-normal text-slate-500">
              archived
            </span>
          ) : null}
        </p>
        <p className="text-sm text-slate-600 tabular-nums">
          {formatPaise(account.balance)}
        </p>
        {error ? (
          <p role="alert" className="mt-1 text-sm text-rose-600">
            {error}
          </p>
        ) : null}
      </div>
      <Button onClick={toggle} pendingAnnouncement="" className="text-sm">
        {account.archived ? 'Unarchive' : 'Archive'}
      </Button>
    </li>
  )
}

function AccountForm() {
  const router = useRouter()
  const create = useServerFn(createAccount)
  const [name, setName] = useState('')
  const [openingBalance, setOpeningBalance] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      parseSignedRupees(openingBalance || '0') // reject bad text before the round trip
      await create({ data: { name, openingBalance } })
      setName('')
      setOpeningBalance('')
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form
      onSubmit={submit}
      className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <h2 className="font-medium">New account</h2>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input
          value={name}
          onValueChange={setName}
          required
          maxLength={100}
          placeholder="Savings"
        />
        <FieldError />
      </Field>
      <Field name="openingBalance">
        <FieldLabel>Opening balance (₹)</FieldLabel>
        <Input
          value={openingBalance}
          onValueChange={setOpeningBalance}
          inputMode="decimal"
          placeholder="0.00"
        />
        <FieldDescription>Use a minus sign for money you owe.</FieldDescription>
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      <Button type="submit">Create account</Button>
    </form>
  )
}
