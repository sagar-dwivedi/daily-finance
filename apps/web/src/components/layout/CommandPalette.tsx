import { useNavigate } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@ui-sdk/react/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@ui-sdk/react/command'
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog'
import { useState } from 'react'

import { getFormOptions } from '#/features/transactions/server'
import type { FormOptions, TxKind } from '#/features/transactions/types'

import { NEW_KEY, PAGES, QUIET_BUTTON } from './nav'

type QuickAdd = {
  value: string
  label: string
  type?: TxKind
  keywords: string[]
}

const ACTIONS: readonly QuickAdd[] = [
  {
    value: 'new',
    label: 'New transaction',
    keywords: ['add', 'record', 'expense', 'income', 'transfer'],
  },
  {
    value: 'new:income',
    label: 'Add income',
    type: 'income',
    keywords: ['salary', 'earned'],
  },
  {
    value: 'new:expense',
    label: 'Add expense',
    type: 'expense',
    keywords: ['spent', 'bought', 'paid'],
  },
  {
    value: 'new:transfer',
    label: 'Add transfer',
    type: 'transfer',
    keywords: ['move', 'between accounts'],
  },
]

/**
 * Jump to a page, an account or a category, or start a transaction, from the
 * keyboard: Cmd/Ctrl+K. Accounts and categories load the first time it opens.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<FormOptions | null>(null)
  const navigate = useNavigate()
  const loadOptions = useServerFn(getFormOptions)

  function onOpenChange(next: boolean) {
    setOpen(next)
    // The pages and actions work without this, so a failed load is ignored.
    if (next && !options) void loadOptions().then(setOptions, () => undefined)
  }

  function run(value: string) {
    setOpen(false)
    const [kind = '', id = ''] = value.split(':')
    if (kind === 'account') {
      void navigate({ to: '/transactions', search: { accountId: id } })
    } else if (kind === 'category') {
      void navigate({ to: '/transactions', search: { categoryId: id } })
    } else if (kind === 'new') {
      const type = ACTIONS.find((action) => action.value === value)?.type
      void navigate({ to: '/transactions/new', search: { type } })
    } else {
      const page = PAGES.find((item) => item.to === value)
      if (page) void navigate({ to: page.to })
    }
  }

  const accounts = options?.accounts.filter((a) => !a.archived) ?? []
  const categories = options?.categories.filter((c) => !c.archived) ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        shortcut="mod+k"
        render={<Button className={`max-md:hidden ${QUIET_BUTTON}`} />}
      >
        Search
        <DialogShortcut />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="inset-x-0 top-[12vh] bottom-auto mx-auto my-0 w-[min(36rem,calc(100%-2rem))] gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Go to</DialogTitle>
        <Command
          onAction={run}
          className="w-full max-w-none rounded-none border-0"
        >
          <div>
            <SearchIcon />
            <CommandInput
              aria-label="Search pages, accounts and actions"
              placeholder="Search pages, accounts and actions…"
            />
          </div>
          <CommandEmpty>Nothing matches.</CommandEmpty>
          <CommandList className="max-h-80">
            <CommandGroup>
              <CommandGroupLabel>Actions</CommandGroupLabel>
              {ACTIONS.map((item) => (
                <CommandItem
                  key={item.value}
                  value={item.value}
                  keywords={item.keywords}
                >
                  {item.label}
                  {item.value === 'new' ? (
                    <CommandShortcut>{NEW_KEY.toUpperCase()}</CommandShortcut>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel>Pages</CommandGroupLabel>
              {PAGES.map((item) => (
                <CommandItem
                  key={item.to}
                  value={item.to}
                  keywords={[...item.keywords]}
                >
                  {item.label}
                  <CommandShortcut>{item.key}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
            {accounts.length > 0 ? (
              <CommandGroup>
                <CommandGroupLabel>Accounts</CommandGroupLabel>
                {accounts.map((account) => (
                  <CommandItem
                    key={account.id}
                    value={`account:${account.id}`}
                    keywords={[account.name, 'account', 'transactions']}
                  >
                    {account.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {categories.length > 0 ? (
              <CommandGroup>
                <CommandGroupLabel>Categories</CommandGroupLabel>
                {categories.map((category) => (
                  <CommandItem
                    key={category.id}
                    value={`category:${category.id}`}
                    keywords={[category.name, 'category', 'transactions']}
                  >
                    {category.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.5 13.5 3.5 3.5" />
    </svg>
  )
}
