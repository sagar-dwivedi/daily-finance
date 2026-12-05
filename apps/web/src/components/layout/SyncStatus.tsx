import { useRouter } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { useEffect, useSyncExternalStore } from 'react'

import { formatPaise } from '#/lib/format'
import { notify } from '#/lib/notify'
import { discard, pending, serverPending, subscribe } from '#/lib/outbox'
import { startSync, syncNow } from '#/lib/sync'

/** Entries saved on this phone while the laptop was out of reach, and a way to send them now. */
export function SyncStatus() {
  const router = useRouter()
  const items = useSyncExternalStore(subscribe, pending, serverPending)
  const waiting = items.filter((item) => !item.error).length

  useEffect(
    () =>
      startSync(async (sent) => {
        await router.invalidate({ sync: true })
        notify(`${sent} ${sent === 1 ? 'entry' : 'entries'} synced`)
      }),
    [router],
  )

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
          <Button className="h-9 shrink-0" onClick={() => void syncNow()}>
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
