import type { ReactNode } from 'react'

/** The placeholder shown where a list has nothing in it yet, with an optional next step. */
export function EmptyState({
  children,
  action,
}: Readonly<{ children: ReactNode; action?: ReactNode }>) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line px-6 py-10 text-center text-sm text-subtle">
      <p>{children}</p>
      {action}
    </div>
  )
}
