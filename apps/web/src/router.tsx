import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { toast } from '@ui-sdk/react/toast'

import { hidesBottomNav } from '#/components/layout/nav'
import { PagePending } from '#/components/layout/PagePending'
import { RouteError } from '#/components/layout/RouteError'

import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // Used by any route without its own errorComponent.
    defaultErrorComponent: RouteError,
    // The real error goes to the log; the screen shows a fixed message.
    defaultOnCatch: (error) => console.error(error),
    // Only show the placeholder if loading takes longer than a blink.
    defaultPendingComponent: PagePending,
    defaultPendingMs: 200,
    scrollRestoration: true,
    // Pages cross-fade instead of swapping; styles.css sets the speed. The types
    // let the stylesheet treat a route change differently from the theme fade,
    // and keep the tab bar live only when both pages show it.
    defaultViewTransition: {
      types: ({ fromLocation, toLocation }) =>
        fromLocation &&
        !hidesBottomNav(fromLocation.pathname) &&
        !hidesBottomNav(toLocation.pathname)
          ? ['route', 'tabs']
          : ['route'],
    },
    defaultPreload: 'intent',
    // A hover preload is reused for 30s, so repeat hovers don't refetch.
    // Saves call router.invalidate({ sync: true }), so balances stay fresh
    // after any change the app makes.
    defaultPreloadStaleTime: 30_000,
  })

  // A toast is about the last thing you did: once you go to another page it's
  // stale, so it goes. (The form navigates first, then shows its own.)
  router.subscribe('onBeforeNavigate', ({ pathChanged }) => {
    if (pathChanged && typeof window !== 'undefined') toast.dismiss()
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
