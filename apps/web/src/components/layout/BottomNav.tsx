import { Link, useRouterState } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import type { ReactNode } from 'react'

import { PAGES } from './nav'

type Page = (typeof PAGES)[number]

const ICON_PROPS = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'size-6',
} as const

const ICONS: Record<Page['to'], ReactNode> = {
  '/': (
    <svg {...ICON_PROPS}>
      <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
    </svg>
  ),
  '/transactions': (
    <svg {...ICON_PROPS}>
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  ),
  '/accounts': (
    <svg {...ICON_PROPS}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
    </svg>
  ),
  '/categories': (
    <svg {...ICON_PROPS}>
      <path d="M3 3h8l10 10-8 8L3 11z" />
      <path d="M7.5 7.5h.01" />
    </svg>
  ),
}

/** No tap flash and no double-tap delay; motion off when the user asks for less. */
const TOUCH =
  'touch-manipulation [-webkit-tap-highlight-color:transparent] motion-reduce:transition-none'

const TAB = `relative flex h-12 items-center justify-center rounded-full text-subtle no-underline transition-[color,scale] duration-200 active:scale-95 data-[status=active]:text-ink ${TOUCH}`

// Written out so Tailwind sees every class: the capsule moves one tab per step.
const SLIDE = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
] as const

function Tab({ page }: Readonly<{ page: Page }>) {
  return (
    <Link
      to={page.to}
      activeOptions={{ exact: page.to === '/' }}
      className={TAB}
    >
      {ICONS[page.to]}
      <span className="sr-only">{page.label}</span>
    </Link>
  )
}

/**
 * The phone's main navigation, in the iOS style: a floating pill of tabs with
 * a capsule that slides to the current one, and the action people repeat,
 * adding a transaction, as a round button beside it.
 */
export function BottomNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  // /transactions/new belongs under Transactions; an unknown path shows no capsule.
  const current = PAGES.findIndex((page) =>
    page.to === '/'
      ? pathname === '/'
      : pathname === page.to || pathname.startsWith(`${page.to}/`),
  )

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-canvas via-canvas/85 to-transparent"
      />
      <div className="relative mx-auto flex max-w-md items-center gap-3 px-4">
        <div className="pointer-events-auto relative grid flex-1 grid-cols-4 gap-0 rounded-full border border-line bg-surface/90 p-1.5 shadow-lg backdrop-blur-xl">
          <span
            aria-hidden="true"
            className={`absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/4)] rounded-full bg-muted transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
              SLIDE[Math.max(current, 0)]
            } ${current < 0 ? 'opacity-0' : ''}`}
          />
          {PAGES.map((page) => (
            <Tab key={page.to} page={page} />
          ))}
        </div>
        <Button
          data-variant="solid"
          aria-label="New transaction"
          className={`pointer-events-auto size-[3.875rem] shrink-0 rounded-full px-0 text-3xl shadow-lg transition-[scale] duration-150 active:scale-90 ${TOUCH}`}
          render={<Link to="/transactions/new" />}
        >
          <span aria-hidden="true">+</span>
        </Button>
      </div>
    </nav>
  )
}
