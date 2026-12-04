/** A round badge with the first letter of a name, for lists of accounts. */
export function Avatar({ name }: Readonly<{ name: string }>) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-subtle uppercase"
    >
      {name.trim().charAt(0) || '?'}
    </span>
  )
}
