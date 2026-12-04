import { useRouter } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { useEffect, useSyncExternalStore } from 'react'

import { createTransaction } from '#/features/transactions/server'
import { formatPaise } from '#/lib/format'
import { notify } from '#/lib/notify'
import { discard, flush, pending, serverPending, subscribe } from '#/lib/outbox'

type Router = ReturnType<typeof useRouter>

async function syncNow(router: Router) {
  const sent = await flush((draft) =>
    createTransaction({ data: draft, signal: AbortSignal.timeout(8000) }),
  )
  if (sent === 0) return
  await router.invalidate({ sync: true })
  notify(`${sent} ${sent === 1 ? 'entry' : 'entries'} synced`)
}

/** Entries saved on this phone while the laptop was out of reach, and a way to send them now. */
export function SyncStatus() {
  const router = useRouter()
  const items = useSyncExternalStore(subscribe, pending, serverPending)
  const waiting = items.filter((item) => !item.error).length
  const hasWaiting = waiting > 0

  // Try when the app opens, when the phone comes back online or into view, and
  // every half minute while something waits (home Wi-Fi may come and go).
  useEffect(() => {
    if (!hasWaiting) return undefined
    const run = () => void syncNow(router)
    run()
    const timer = setInterval(run, 30_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    window.addEventListener('online', run)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', run)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [hasWaiting, router])

  if (items.length === 0) return null
  return (
    <output
      aria-label="Entries waiting to sync"
      className="mb-4 block panel p-3 text-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <p>
          {waiting > 0
            ? `${waiting} waiting to sync with your laptop`
            : 'Some entries need your attention'}
        </p>
        {waiting > 0 ? (
          <Button className="h-9 shrink-0" onClick={() => void syncNow(router)}>
            Sync now
          </Button>
        ) : null}
      </div>
      <ul className="mt-2 divide-y divide-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate">
                {item.draft.kind === 'income' ? '+' : ''}
                {formatPaise(Math.round(Number(item.draft.amount) * 100))}
                {' · '}
                {item.draft.kind} · {item.draft.date}
              </p>
              {item.error ? (
                <p className="text-danger">Couldn't sync: {item.error}</p>
              ) : null}
            </div>
            <Button
              className="h-9 shrink-0"
              onClick={() => discard(item.id)}
              aria-label="Discard this entry"
            >
              Discard
            </Button>
          </li>
        ))}
      </ul>
    </output>
  )
}
