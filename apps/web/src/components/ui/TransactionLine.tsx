import { formatPaise } from '#/lib/format'

import { TruncatedText } from './TruncatedText'

type Kind = 'income' | 'expense' | 'transfer'

const SIGN: Record<Kind, string> = { income: '+', expense: '−', transfer: '' }
const TONE: Record<Kind, string> = {
  income: 'text-income',
  expense: 'text-ink',
  transfer: 'text-subtle',
}

/**
 * One transaction as a list row. With `account`, wide screens show it and the
 * category tag as their own columns; narrow screens fold them under the title.
 */
export function TransactionLine({
  title,
  meta,
  account,
  tag,
  kind,
  amount,
}: Readonly<{
  title: string
  meta: string
  account?: string
  tag?: string | null
  kind: Kind
  amount: number
}>) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <TruncatedText text={title} className="text-sm font-medium" />
        <p
          className={`truncate text-xs text-subtle ${account ? 'md:hidden' : ''}`}
        >
          {meta}
        </p>
      </div>
      {account ? (
        <p className="hidden w-48 shrink-0 truncate text-sm text-subtle md:block lg:w-64">
          {account}
        </p>
      ) : null}
      {tag !== undefined ? (
        <div className="hidden w-36 shrink-0 sm:block lg:w-44">
          {tag ? (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-subtle">
              {tag}
            </span>
          ) : null}
        </div>
      ) : null}
      <p
        className={`w-28 shrink-0 text-right text-sm font-medium tabular-nums lg:w-36 ${TONE[kind]}`}
      >
        {SIGN[kind]}
        {formatPaise(amount)}
      </p>
    </div>
  )
}
