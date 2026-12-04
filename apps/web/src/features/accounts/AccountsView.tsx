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
import { type SyntheticEvent, useState } from 'react'

import { AmountInput } from '#/components/form/AmountInput'
import { PageHeader } from '#/components/layout/PageHeader'
import { ArchiveSheet } from '#/components/ui/ArchiveSheet'
import { Avatar } from '#/components/ui/Avatar'
import { EmptyState } from '#/components/ui/EmptyState'
import { newAccountDialog } from '#/lib/create-dialogs'
import { formatPaise } from '#/lib/format'
import { parseSignedRupees } from '#/lib/money'
import { notify } from '#/lib/notify'
import { sheetFocus } from '#/lib/sheet-focus'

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
  const total = active.reduce((sum, a) => sum + a.balance, 0)
  return (
    <div className="space-y-6 sm:space-y-10">
      <PageHeader
        title="Accounts"
        description="Where your money sits."
        actions={<NewAccountDialog />}
      />

      {active.length > 0 ? (
        <div className="panel p-4 sm:p-5">
          <p className="section-label">Total balance</p>
          <p
            className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums ${
              total < 0 ? 'text-expense' : ''
            }`}
          >
            {formatPaise(total)}
          </p>
          <p className="mt-1 text-sm text-subtle">
            Across {active.length}{' '}
            {active.length === 1 ? 'account' : 'accounts'}
          </p>
        </div>
      ) : null}

      <section className="space-y-3">
        <h2 className="section-label">Active</h2>
        {active.length === 0 ? (
          <EmptyState
            action={
              <Button onClick={() => void newAccountDialog.open()}>
                Add an account
              </Button>
            }
          >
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
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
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

  const toggle = () => {
    setError(null)
    const archiving = !account.archived
    return change(archiving)
      .then(() =>
        archiving
          ? notify('Account archived', {
              action: {
                label: 'Undo',
                onAction: () => void change(false).catch(fail),
              },
            })
          : notify('Account restored'),
      )
      .catch(fail)
  }

  return (
    <li className="relative flex items-center gap-3 panel p-4 transition-colors hover:bg-muted/40 sm:p-5">
      <Avatar name={account.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {/* The link stretches over the whole card, so a tap anywhere opens
              this account's transactions. */}
          <Link
            to="/transactions"
            search={{ accountId: account.id }}
            className="no-underline after:absolute after:inset-0"
          >
            {account.name}
          </Link>
          {account.archived ? (
            <span className="ml-2 text-xs font-normal text-subtle">
              archived
            </span>
          ) : null}
        </p>
        {error ? (
          <p role="alert" className="mt-1 text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <p
        className={`shrink-0 text-base font-semibold tabular-nums ${
          account.balance < 0 ? 'text-expense' : ''
        }`}
      >
        {formatPaise(account.balance)}
      </p>
      <ArchiveSheet
        name={account.name}
        archived={account.archived}
        onConfirm={toggle}
        restoreNote="It shows up in your active accounts again, and its balance counts toward your total."
        archiveNote="It's hidden from your active accounts and left out of your total balance. Its transactions and history stay, and you can restore it any time."
      />
    </li>
  )
}

function NewAccountDialog() {
  return (
    <Dialog presentation="auto" controller={newAccountDialog}>
      {/* On a phone the tab bar's round button opens this instead. */}
      <DialogTrigger
        className="max-md:hidden"
        render={<Button data-variant="solid" />}
      >
        New account
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent
        initialFocus={sheetFocus()}
        className="gap-3 p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
      >
        <div className="flex flex-col gap-1">
          <DialogTitle>New account</DialogTitle>
          <DialogDescription>A bank, wallet or card.</DialogDescription>
        </div>
        <AccountForm onCreated={() => newAccountDialog.close()} />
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
      // Close first, so the sheet slides away on its own, then refresh behind it.
      onCreated()
      await router.invalidate({ sync: true })
      notify('Account created')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={submit} className="touch-form flex flex-col gap-4">
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input
          value={name}
          onValueChange={setName}
          required
          maxLength={100}
          placeholder="e.g. Savings"
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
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
      <div className="flex justify-end gap-2 max-sm:flex-col-reverse">
        <DialogClose
          type="button"
          className="max-sm:h-11 max-sm:border-transparent max-sm:bg-transparent max-sm:text-subtle"
        >
          Cancel
        </DialogClose>
        <Button type="submit" data-variant="solid" className="max-sm:h-11">
          Create account
        </Button>
      </div>
    </form>
  )
}
