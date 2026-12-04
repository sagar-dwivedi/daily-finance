/** The app's pages, in nav order. The header, the mobile menu and the palette all read this. */
export const PAGES = [
  { to: '/', label: 'Overview', key: '1', keywords: ['dashboard', 'home'] },
  {
    to: '/transactions',
    label: 'Transactions',
    key: '2',
    keywords: ['history', 'list'],
  },
  {
    to: '/accounts',
    label: 'Accounts',
    key: '3',
    keywords: ['bank', 'balance'],
  },
  { to: '/categories', label: 'Categories', key: '4', keywords: ['labels'] },
] as const

/** Whether a path belongs under a page: /transactions/new is under Transactions. */
export function isCurrentPage(to: string, pathname: string): boolean {
  return to === '/'
    ? pathname === '/'
    : pathname === to || pathname.startsWith(`${to}/`)
}

/** The key that starts a new transaction. */
export const NEW_KEY = 'n'

/** ui-sdk has no quiet button variant; header tools use this so "New transaction" leads. */
export const QUIET_BUTTON =
  'border-transparent bg-transparent text-subtle hover:bg-muted hover:text-ink'

/** New and edit transaction are a focused task with their own action bar. */
export function hidesBottomNav(pathname: string): boolean {
  return pathname.startsWith('/transactions/')
}
