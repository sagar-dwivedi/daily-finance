import { Link, useRouterState } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { type ReactNode, useEffect, useState } from 'react'

import { newAccountDialog, newCategoryDialog } from '#/lib/create-dialogs'

import { hidesBottomNav, isCurrentPage, PAGES } from './nav'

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

/**
 * What the round button does on pages with their own "new" action; elsewhere it
 * starts a transaction. The page's header button is hidden on a phone, so this
 * is the one place to reach it.
 */
const PAGE_ACTIONS: Record<string, { label: string; open: () => void }> = {
  '/accounts': {
    label: 'New account',
    open: () => void newAccountDialog.open(),
  },
  '/categories': {
    label: 'New category',
    open: () => void newCategoryDialog.open(),
  },
}

const FAB = `pointer-events-auto size-15.5 shrink-0 rounded-full px-0 shadow-lg transition-[scale] duration-150 active:scale-90 touch-manipulation [-webkit-tap-highlight-color:transparent] motion-reduce:transition-none`

/** No tap flash and no double-tap delay; motion off when the user asks for less. */
const TOUCH =
  'touch-manipulation [-webkit-tap-highlight-color:transparent] motion-reduce:transition-none'

const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]'
/** A touch of overshoot, so the capsule settles on a tab instead of stopping dead. */
const SPRING = 'ease-[cubic-bezier(0.34,1.35,0.64,1)]'

/** The frosted pill. Both the full bar and the collapsed one use it. */
const PILL =
  'rounded-full border border-line bg-surface/90 shadow-lg backdrop-blur-xl'

const TAB = `relative flex h-12 items-center justify-center rounded-full text-subtle no-underline transition-[color,scale] duration-200 active:scale-95 data-[status=active]:text-ink data-[status=active]:*:fill-ink/15 [&>svg]:transition-transform [&>svg]:duration-300 data-[status=active]:[&>svg]:-translate-y-px data-[status=active]:[&>svg]:scale-110 ${TOUCH}`

// Written out so Tailwind sees every class: the capsule moves one tab per step.
const SLIDE = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
] as const

function Tab({ page, current }: Readonly<{ page: Page; current: boolean }>) {
  return (
    <Link
      to={page.to}
      activeOptions={{ exact: page.to === '/' }}
      className={TAB}
      // Like iOS: tapping the tab you are on goes back to the top.
      onClick={() => {
        if (current) window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
    >
      {ICONS[page.to]}
      <span className="sr-only">{page.label}</span>
    </Link>
  )
}

/** How far to move in one direction before the bar reacts, so it doesn't flutter. */
const DOWN = 32
const UP = 24

/**
 * Scrolling down collapses the pill to the current tab; scrolling up, nearing
 * the top, or reaching the end of the page (where you'd go next) expands it.
 * While typing, the whole bar steps aside for the keyboard (see styles.css).
 */
function useNavState() {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let direction = 0
    let anchor = last // where the current run in one direction began
    const onScroll = () => {
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      // Rubber-banding past either end isn't a scroll the reader chose.
      if (y < 0 || y > max) return
      const delta = y - last
      last = y
      if (delta === 0) return
      if (Math.sign(delta) !== direction) {
        direction = Math.sign(delta)
        anchor = y - delta
      }
      const travelled = y - anchor
      if (y <= 80 || y >= max - 8 || travelled <= -UP) setCompact(false)
      else if (travelled >= DOWN) setCompact(true)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  return { compact, expand: () => setCompact(false) }
}

/**
 * The phone's main navigation, in the iOS style: a floating pill of tabs with
 * a capsule that slides to the current one, and the action people repeat,
 * adding a transaction, as a round button beside it. Scrolling collapses the
 * pill to the current tab. Only transform and opacity animate, so it stays on
 * the GPU and doesn't re-lay-out the page.
 */
export function BottomNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  // The bar hides when the page does, not the moment a tap starts navigating,
  // so it can fade with the page instead of vanishing while the old one shows.
  const shownPath = useRouterState({
    select: (state) =>
      state.resolvedLocation?.pathname ?? state.location.pathname,
  })
  // /transactions/new belongs under Transactions; an unknown path shows no capsule.
  const current = PAGES.findIndex((page) => isCurrentPage(page.to, pathname))
  const hereIcon = ICONS[PAGES[Math.max(current, 0)]?.to ?? '/']

  const { compact, expand } = useNavState()
  const action = PAGE_ACTIONS[pathname]
  // New and edit are a focused task with their own action bar.
  if (hidesBottomNav(shownPath)) return null

  return (
    <nav
      aria-label="Main"
      data-bottom-nav=""
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-10 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] transition-[translate,visibility] duration-300 [view-transition-name:bottom-nav] ${EASE} motion-reduce:transition-none md:hidden`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-canvas via-canvas/85 to-transparent"
      />
      <div className="relative mx-auto flex max-w-md items-center gap-3 px-4">
        <div className="pointer-events-auto relative h-15.5 flex-1">
          <div
            inert={compact}
            className={`${PILL} absolute inset-0 grid origin-left grid-cols-4 p-1.5 transition-[scale,opacity,visibility] duration-300 ${EASE} motion-reduce:transition-none ${
              compact ? 'invisible scale-x-25 opacity-0' : ''
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/4)] rounded-full bg-muted transition-[translate,opacity] duration-400 ${SPRING} motion-reduce:transition-none ${
                SLIDE[Math.max(current, 0)]
              } ${current < 0 ? 'opacity-0' : ''}`}
            />
            {PAGES.map((page, index) => (
              <Tab key={page.to} page={page} current={index === current} />
            ))}
          </div>
          <button
            type="button"
            aria-label="Show navigation"
            inert={!compact}
            onClick={expand}
            className={`${PILL} absolute top-0 left-0 grid h-full w-18 origin-left place-items-center text-ink transition-[scale,opacity,visibility] duration-300 ${EASE} active:scale-95 motion-reduce:transition-none ${TOUCH} ${
              compact ? '' : 'pointer-events-none invisible scale-90 opacity-0'
            }`}
          >
            <span className="grid h-12 w-15 place-items-center rounded-full bg-muted *:fill-ink/15">
              {hereIcon}
            </span>
          </button>
        </div>
        {action ? (
          <Button
            type="button"
            data-variant="solid"
            aria-label={action.label}
            className={FAB}
            onClick={action.open}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="size-7"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Button>
        ) : (
          <Button
            data-variant="solid"
            aria-label="New transaction"
            className={FAB}
            render={<Link to="/transactions/new" />}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="size-7"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Button>
        )}
      </div>
    </nav>
  )
}
