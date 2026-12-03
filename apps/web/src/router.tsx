import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { RouteError } from '#/components/layout/RouteError'

import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // Used by any route without its own errorComponent.
    defaultErrorComponent: RouteError,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // Preloaded data is never reused: balances must reflect the latest
    // transactions. Costs one extra fetch after a hover preload; raise this
    // only if that cost matters more than fresh numbers.
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
