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
import type { ReactNode } from 'react'

import { CommandPalette } from './CommandPalette'
import { ThemeMenu } from './ThemeMenu'

/** Router links get data-status="active" on the current page; style from that. */
const NAV_LINK =
  'rounded-md px-3 py-1.5 text-sm font-medium text-subtle transition-colors hover:text-ink data-[status=active]:bg-muted data-[status=active]:text-ink'

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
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
            <span className="max-sm:sr-only">Daily Finance</span>
          </Link>
          <Separator orientation="vertical" className="h-5 self-center" />
          <NavigationMenu aria-label="Main" className="min-w-0 overflow-x-auto">
            <NavigationMenuList className="gap-1">
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={NAV_LINK}
                  render={<Link to="/" activeOptions={{ exact: true }} />}
                >
                  Overview
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={NAV_LINK}
                  render={<Link to="/transactions" />}
                >
                  Transactions
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={NAV_LINK}
                  render={<Link to="/accounts" />}
                >
                  Accounts
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={NAV_LINK}
                  render={<Link to="/categories" />}
                >
                  Categories
                </NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <CommandPalette />
            <ThemeMenu />
            {onNewTransaction ? null : (
              <Button
                data-variant="solid"
                render={<Link to="/transactions/new" />}
              >
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New transaction</span>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10"
      >
        {children}
      </main>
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
