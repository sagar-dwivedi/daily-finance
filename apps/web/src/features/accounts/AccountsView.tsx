import { Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@ui-sdk/react/button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { toast } from '@ui-sdk/react/toast'
import { type SyntheticEvent, useState } from 'react'

import { AmountInput } from '#/components/form/AmountInput'
import { PageHeader } from '#/components/layout/PageHeader'
import { Avatar } from '#/components/ui/Avatar'
import { EmptyState } from '#/components/ui/EmptyState'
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
      <PageHeader
        title="Accounts"
        description="Where your money sits. Archived accounts keep their history."
        actions={<NewAccountDialog />}
      />

      <section className="space-y-3">
        <h2 className="section-label">Active</h2>
        {active.length === 0 ? (
          <EmptyState>
            No active accounts yet. Create one to start recording money.
          </EmptyState>
        ) : (
          <AccountList accounts={active} />
        )}
      </section>

      {archived.length > 0 ? (
        <section className="space-y-3">
          <h2 className="section-label">Archived</h2>
          <AccountList accounts={archived} />
        </section>
      ) : null}
    </div>
  )
}

function AccountList({ accounts }: Readonly<{ accounts: AccountRow[] }>) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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

  const fail = (err: unknown) =>
    setError(err instanceof Error ? err.message : 'Something went wrong')
  const change = (archiving: boolean) =>
    (archiving
      ? archive({ data: { id: account.id } })
      : unarchive({ data: { id: account.id } })
    ).then(() => router.invalidate({ sync: true }))

  // Returning the promise keeps the button pending until the change lands.
  const toggle = () => {
    setError(null)
    const archiving = !account.archived
    return change(archiving)
      .then(() =>
        archiving
          ? toast.success('Account archived', {
              action: {
                label: 'Undo',
                onAction: () => void change(false).catch(fail),
              },
            })
          : toast.success('Account restored'),
      )
      .catch(fail)
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-4 panel p-5">
      <div className="flex items-center gap-3">
        <Avatar name={account.name} />
        <div>
          <p className="text-sm font-medium">
            <Link
              to="/transactions"
              search={{ accountId: account.id }}
              className="no-underline hover:underline"
            >
              {account.name}
            </Link>
            {account.archived ? (
              <span className="ml-2 text-xs font-normal text-subtle">
                archived
              </span>
            ) : null}
          </p>
          <p
            className={`text-sm tabular-nums ${
              account.balance < 0 ? 'text-expense' : 'text-subtle'
            }`}
          >
            {formatPaise(account.balance)}
          </p>
          {error ? (
            <p role="alert" className="mt-1 text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <Button onClick={toggle}>
        {account.archived ? 'Unarchive' : 'Archive'}
      </Button>
    </li>
  )
}

function NewAccountDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button data-variant="solid" />}>
        New account
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>New account</DialogTitle>
          <DialogDescription>
            Add a place your money sits, such as a bank, wallet or card.
          </DialogDescription>
        </div>
        <AccountForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AccountForm({ onCreated }: Readonly<{ onCreated: () => void }>) {
  const router = useRouter()
  const create = useServerFn(createAccount)
  const [name, setName] = useState('')
  const [openingBalance, setOpeningBalance] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      const text = openingBalance === null ? '' : openingBalance.toFixed(2)
      parseSignedRupees(text || '0') // reject bad text before the round trip
      await create({ data: { name, openingBalance: text } })
      await router.invalidate({ sync: true })
      toast.success('Account created')
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-5">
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
        <AmountInput value={openingBalance} onValueChange={setOpeningBalance} />
        <FieldDescription>Use a minus sign for money you owe.</FieldDescription>
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <DialogClose type="button">Cancel</DialogClose>
        <Button type="submit" data-variant="solid">
          Create account
        </Button>
      </div>
    </form>
  )
}
