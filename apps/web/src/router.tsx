import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { PagePending } from '#/components/layout/PagePending'
import { RouteError } from '#/components/layout/RouteError'

import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // Used by any route without its own errorComponent.
    defaultErrorComponent: RouteError,
    // Only show the placeholder if loading takes longer than a blink.
    defaultPendingComponent: PagePending,
    defaultPendingMs: 200,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // A hover preload is reused for 30s, so repeat hovers don't refetch.
    // Saves call router.invalidate({ sync: true }), so balances stay fresh
    // after any change the app makes.
    defaultPreloadStaleTime: 30_000,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
