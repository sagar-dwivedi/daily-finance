import { Link, useRouterState } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@ui-sdk/react/navigation-menu'
import { Separator } from '@ui-sdk/react/separator'
import {
  Toast,
  ToastAction,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from '@ui-sdk/react/toast'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import { syncThemeColor } from '#/lib/color-scheme'

import { BottomNav } from './BottomNav'
import { CommandPalette } from './CommandPalette'
import { PAGES } from './nav'
import { SyncStatus } from './SyncStatus'
import { ThemeToggle } from './ThemeToggle'
import { useNavIndicator } from './useNavIndicator'
import { useNavShortcuts } from './useNavShortcuts'

/** Router links get data-status="active" on the current page; style from that. */
const NAV_LINK =
  'relative z-10 rounded-md px-3 py-1.5 text-sm font-medium text-subtle transition-colors hover:text-ink data-[status=active]:text-ink'

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const [updateReady, setUpdateReady] = useState(false)
  useEffect(() => syncThemeColor(), [])
  useEffect(() => {
    // Production only: the dev server's files change on every edit.
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      let waitingWorker: ServiceWorker | null = null
      const applyUpdate = () =>
        waitingWorker?.postMessage({ type: 'SKIP_WAITING' })
      const updateReadyEvent = () => setUpdateReady(true)

      void navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((current) => {
          // Check for a new worker when the app is opened, even if the browser
          // would otherwise reuse a cached copy of sw.js.
          void current.update()
          current.addEventListener('updatefound', () => {
            const installing = current.installing
            installing?.addEventListener('statechange', () => {
              if (
                installing.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                waitingWorker = installing
                updateReadyEvent()
              }
            })
          })
        })
        .catch(() => undefined)

      window.addEventListener('pwa-apply-update', applyUpdate)
      return () => {
        waitingWorker = null
        window.removeEventListener('pwa-apply-update', applyUpdate)
      }
    }
    return undefined
  }, [])
  useNavShortcuts()
  const navBox = useRef<HTMLDivElement>(null)
  useNavIndicator(navBox)
  // The button would point at the page you are already on.
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const onNewTransaction = pathname === '/transactions/new'
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only z-20 rounded-md bg-surface px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-surface/80 backdrop-blur [view-transition-name:app-header]">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-10">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight no-underline"
          >
            <span
              aria-hidden="true"
              className="grid size-6 place-items-center rounded-md bg-brand text-xs font-semibold text-brand-foreground"
            >
              ₹
            </span>
            Daily Finance
          </Link>
          <Separator
            orientation="vertical"
            className="h-5 self-center max-md:hidden"
          />
          <div ref={navBox} className="relative max-md:hidden">
            <span aria-hidden="true" data-nav-indicator="" />
            <NavigationMenu aria-label="Main">
              <NavigationMenuList className="gap-1">
                {PAGES.map((page) => (
                  <NavigationMenuItem key={page.to}>
                    <NavigationMenuLink
                      className={NAV_LINK}
                      render={
                        <Link
                          to={page.to}
                          activeOptions={{ exact: page.to === '/' }}
                        />
                      }
                    >
                      {page.label}
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <CommandPalette />
            <ThemeToggle />
            {onNewTransaction ? null : (
              <Button
                data-variant="solid"
                className="max-md:hidden"
                render={<Link to="/transactions/new" />}
              >
                New transaction
              </Button>
            )}
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto max-w-[1600px] px-4 py-6 max-md:pb-28 sm:px-6 sm:py-8 lg:px-10 lg:py-10"
      >
        {updateReady ? (
          <output className="mb-4 flex items-center justify-between gap-3 panel p-3 text-sm">
            <span>An app update is ready.</span>
            <Button
              className="h-9 shrink-0"
              onClick={() => window.dispatchEvent(new Event('pwa-apply-update'))}
            >
              Update now
            </Button>
          </output>
        ) : null}
        <SyncStatus />
        {children}
      </main>
      <BottomNav />
      <ToastRegion side="bottom" align="end" maxVisible={1}>
        {() => (
          <Toast>
            <ToastTitle />
            <ToastDescription />
            <ToastAction />
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}
