import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'

/**
 * Shown when a route's loader or render throws. The router logs the real error
 * (see getRouter); the screen shows a fixed message so internal details stay
 * hidden.
 */
export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter()

  // Re-run the loaders first so a retry fetches fresh data, then re-render.
  const retry = () => {
    void router.invalidate().then(() => reset())
  }

  return (
    <div className="flex min-h-[50vh] w-full items-center py-10">
      <section
        role="alert"
        className="w-full rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
      >
        <div className="mb-5 grid size-11 place-items-center rounded-full bg-danger-soft text-lg font-semibold text-danger" aria-hidden="true">
          !
        </div>
        <div className="space-y-2">
          <p className="section-label">Page unavailable</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            We couldn’t load this page
          </h1>
          <p className="text-sm leading-6 text-subtle">
            Your data is safe. Check your connection and try again, or return to
            the overview.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button data-variant="solid" onClick={retry}>
            Try again
          </Button>
          <Button
            data-variant="outline"
            render={<Link to="/" />}
          >
            Go to overview
          </Button>
        </div>
      </section>
    </div>
  )
}
