/** Shown while a page's data is still loading. Appears only after a short delay. */
export function PagePending() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className="animate-pulse space-y-6"
    >
      <div className="h-8 w-48 rounded-md bg-muted" />
      <div className="h-32 panel" />
      <div className="h-64 panel" />
    </div>
  )
}
