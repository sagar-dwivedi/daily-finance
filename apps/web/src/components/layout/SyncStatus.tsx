import { useRouter } from '@tanstack/react-router'
import { Button } from '@ui-sdk/react/button'
import { useEffect, useState, useSyncExternalStore } from 'react'

import { formatPaise } from '#/lib/format'
import { notify } from '#/lib/notify'
import { discard, pending, serverPending, subscribe } from '#/lib/outbox'
import { startSync, syncNow } from '#/lib/sync'

/** Entries saved on this phone while the laptop was out of reach, and a way to send them now. */
export function SyncStatus() {
  const router = useRouter()
  const items = useSyncExternalStore(subscribe, pending, serverPending)
  const waiting = items.filter((item) => !item.error).length
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [offlineConfirmed, setOfflineConfirmed] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const update = () => {
      const isOnline = navigator.onLine
      setOnline(isOnline)
      if (timer !== undefined) clearTimeout(timer)
      if (isOnline) {
        setOfflineConfirmed(false)
      } else {
        timer = setTimeout(() => setOfflineConfirmed(true), 1200)
      }
    }
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      if (timer !== undefined) clearTimeout(timer)
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(
    () =>
      startSync(async (sent) => {
        await router.invalidate({ sync: true })
        notify(`${sent} ${sent === 1 ? 'entry' : 'entries'} synced`)
      }),
    [router],
  )

  if (items.length === 0 && (online || !offlineConfirmed)) return null
  return (
    <output
      aria-label={waiting ? 'Entries waiting to sync' : 'Connection status'}
      className="mb-4 block panel p-3 text-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <p>
          {waiting > 0
            ? `${waiting} saved on this phone. They’ll sync when your laptop is available.`
            : items.length > 0
              ? 'Some entries need your attention'
              : 'Offline: saved pages may be out of date'}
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
