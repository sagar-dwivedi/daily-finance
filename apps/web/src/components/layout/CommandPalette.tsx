import { useNavigate } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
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

const PAGES = [
  { to: '/', label: 'Overview', keywords: ['dashboard', 'home'] },
  { to: '/transactions', label: 'Transactions', keywords: ['history', 'list'] },
  { to: '/accounts', label: 'Accounts', keywords: ['bank', 'balance'] },
  { to: '/categories', label: 'Categories', keywords: ['labels'] },
] as const

const ACTIONS = [
  {
    to: '/transactions/new',
    label: 'New transaction',
    keywords: ['add', 'record', 'expense', 'income', 'transfer'],
  },
] as const

/** Jump to any page or start a transaction from the keyboard: Cmd/Ctrl+K. */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  function run(value: string) {
    const target = [...ACTIONS, ...PAGES].find((item) => item.to === value)
    setOpen(false)
    if (target) void navigate({ to: target.to })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        shortcut="mod+k"
        render={<Button className="max-md:hidden" />}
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
              aria-label="Search pages and actions"
              placeholder="Search pages and actions…"
            />
          </div>
          <CommandEmpty>Nothing matches.</CommandEmpty>
          <CommandList className="max-h-80">
            <CommandGroup>
              <CommandGroupLabel>Actions</CommandGroupLabel>
              {ACTIONS.map((item) => (
                <CommandItem
                  key={item.to}
                  value={item.to}
                  keywords={[...item.keywords]}
                >
                  {item.label}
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
                </CommandItem>
              ))}
            </CommandGroup>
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
