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
import { type ReactNode, useEffect } from 'react'

import { syncThemeColor } from '#/lib/color-scheme'

import { BottomNav } from './BottomNav'
import { CommandPalette } from './CommandPalette'
import { PAGES } from './nav'
import { ThemeToggle } from './ThemeToggle'

/** Router links get data-status="active" on the current page; style from that. */
const NAV_LINK =
  'rounded-md px-3 py-1.5 text-sm font-medium text-subtle transition-colors hover:text-ink data-[status=active]:bg-muted data-[status=active]:text-ink'

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  useEffect(() => syncThemeColor(), [])
  // The button would point at the page you are already on.
  const onNewTransaction = useRouterState({
    select: (state) => state.location.pathname === '/transactions/new',
  })
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only z-20 rounded-md bg-surface px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-surface/80 backdrop-blur">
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
          <NavigationMenu aria-label="Main" className="max-md:hidden">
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
        {children}
      </main>
      <BottomNav />
      <ToastRegion side="bottom" align="end">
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
