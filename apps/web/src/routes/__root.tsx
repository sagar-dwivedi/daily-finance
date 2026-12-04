import { TanStackDevtools } from '@tanstack/react-devtools'
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { Preferences } from '@ui-sdk/react/preferences'
import type { ReactNode } from 'react'

import { AppShell } from '#/components/layout/AppShell'
import { colorScheme, THEME_COLORS } from '#/lib/color-scheme'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        // resizes-content: the keyboard shrinks the page itself, so a bottom
        // sheet rides above it instead of being pushed around by a scroll.
        content:
          'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content',
      },
      { title: 'Daily Finance' },
      // Tints the phone's status bar and address bar (the dark tag is in the
      // document head below: the router keeps one meta tag per name), and
      // stops a white flash before the styles load in dark mode.
      { name: 'color-scheme', content: 'light dark' },
      {
        name: 'theme-color',
        content: THEME_COLORS.light,
        media: '(prefers-color-scheme: light)',
      },
      // Private finance data: keep search engines from indexing any page.
      { name: 'robots', content: 'noindex, nofollow' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // Lets the phone install the app and open it with the laptop off.
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
})

function RootComponent() {
  return (
    <RootDocument>
      <AppShell>
        <Outlet />
      </AppShell>
    </RootDocument>
  )
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <HeadContent />
        <meta
          name="theme-color"
          content={THEME_COLORS.dark}
          media="(prefers-color-scheme: dark)"
        />
      </head>
      <body>
        <Preferences preferences={[colorScheme]}>{children}</Preferences>
        <TanStackDevtools
          config={{ position: 'bottom-right' }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  return (
    <div className="space-y-4 py-16 text-center">
      <p className="text-sm font-medium text-subtle">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-subtle">
        The page you were looking for doesn't exist or has moved.
      </p>
      <Link
        to="/"
        className="inline-block text-brand underline underline-offset-4"
      >
        Back to the overview
      </Link>
    </div>
  )
}
