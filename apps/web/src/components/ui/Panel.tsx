import type { ReactNode } from 'react'

/** A card with a small title bar, and an optional link or action on its right. */
export function Panel({
  title,
  action,
  children,
}: Readonly<{ title: string; action?: ReactNode; children: ReactNode }>) {
  return (
    <section className="overflow-hidden panel">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="section-label">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  )
}
