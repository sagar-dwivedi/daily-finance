/** The app's pages, in nav order. The header, the mobile menu and the palette all read this. */
export const PAGES = [
  { to: '/', label: 'Overview', keywords: ['dashboard', 'home'] },
  { to: '/transactions', label: 'Transactions', keywords: ['history', 'list'] },
  { to: '/accounts', label: 'Accounts', keywords: ['bank', 'balance'] },
  { to: '/categories', label: 'Categories', keywords: ['labels'] },
] as const

/** ui-sdk has no quiet button variant; header tools use this so "New transaction" leads. */
export const QUIET_BUTTON =
  'border-transparent bg-transparent text-subtle hover:bg-muted hover:text-ink'
