import { useNavigate } from '@tanstack/react-router'
import { useShortcut } from '@ui-sdk/react/shortcuts'

import { NEW_KEY, PAGES } from './nav'

/**
 * Number keys jump between the pages and N starts a transaction. Plain keys
 * stay with a text field while you type in it, so these never get in the way.
 */
export function useNavShortcuts() {
  const navigate = useNavigate()
  const [overview, transactions, accounts, categories] = PAGES

  useShortcut(overview.key, () => void navigate({ to: overview.to }), {
    description: `Go to ${overview.label}`,
  })
  useShortcut(transactions.key, () => void navigate({ to: transactions.to }), {
    description: `Go to ${transactions.label}`,
  })
  useShortcut(accounts.key, () => void navigate({ to: accounts.to }), {
    description: `Go to ${accounts.label}`,
  })
  useShortcut(categories.key, () => void navigate({ to: categories.to }), {
    description: `Go to ${categories.label}`,
  })
  useShortcut(NEW_KEY, () => void navigate({ to: '/transactions/new' }), {
    description: 'New transaction',
  })
}
