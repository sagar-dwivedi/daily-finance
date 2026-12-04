/** One page of `items`. A requested page outside the range is clamped to it. */
export function paginate<T>(
  items: readonly T[],
  requested: number,
  size: number,
) {
  const pageCount = Math.max(1, Math.ceil(items.length / size))
  const page = Math.min(Math.max(requested, 1), pageCount)
  const start = (page - 1) * size
  return { items: items.slice(start, start + size), page, pageCount }
}
