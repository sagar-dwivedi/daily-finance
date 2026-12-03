import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { useEffect } from 'react'

/**
 * Shown when a route's loader or render throws. The real error is logged for
 * developers; the screen shows a fixed message so internal details stay hidden.
 */
export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()

  useEffect(() => {
    console.error(error)
  }, [error])

  // Re-run the loaders first so a retry fetches fresh data, then re-render.
  const retry = () => {
    void router.invalidate().then(() => reset())
  }

  return (
    <div role="alert" className="space-y-4 rounded-xl bg-danger-soft p-6">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold text-danger">
          Something went wrong
        </h1>
        <p className="text-sm text-ink">
          We couldn't load this page. Try again in a moment.
        </p>
      </div>
      <Button onClick={retry}>Try again</Button>
    </div>
  )
}
