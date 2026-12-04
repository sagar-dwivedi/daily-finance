import type { ReactNode } from 'react'

/** The title, short description and primary actions every screen starts with. */
export function PageHeader({
  title,
  description,
  actions,
}: Readonly<{
  title: string
  description?: string
  actions?: ReactNode
}>) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="mt-1 text-sm text-subtle">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex items-center gap-2">{actions}</div>
      ) : null}
    </header>
  )
}
