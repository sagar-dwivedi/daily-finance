import { Button } from '@ui-sdk/react/button'
import { DateInput } from '@ui-sdk/react/date-input'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from '@ui-sdk/react/drawer'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'

import { LOCALE } from '#/lib/format'

import type { FormOptions, TransactionFilters } from './types'

/** Stands in for "no filter" in a Select, since an empty value isn't an option. */
export const ALL = 'all'

type Controls = Readonly<{
  filters: TransactionFilters
  options: FormOptions
  update: (patch: Partial<TransactionFilters>) => void
}>

/** The date, account and category filters. The type filter is the tabs above. */
export function FilterFields({ filters, options, update }: Controls) {
  return (
    <>
      <Field name="from">
        <FieldLabel>From</FieldLabel>
        <DateInput
          locale={LOCALE}
          className="w-full"
          value={filters.from ?? null}
          onValueChange={(value) => update({ from: value ?? undefined })}
        />
      </Field>
      <Field name="to">
        <FieldLabel>To</FieldLabel>
        <DateInput
          locale={LOCALE}
          className="w-full"
          value={filters.to ?? null}
          onValueChange={(value) => update({ to: value ?? undefined })}
        />
      </Field>
      <Field name="account">
        <FieldLabel>Account</FieldLabel>
        <Select
          presentation="auto"
          value={filters.accountId ?? ALL}
          onValueChange={(value) =>
            update({ accountId: value && value !== ALL ? value : undefined })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All accounts</SelectItem>
            {options.accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
                {a.archived ? ' (archived)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field name="category">
        <FieldLabel>Category</FieldLabel>
        <Select
          presentation="auto"
          value={filters.categoryId ?? ALL}
          onValueChange={(value) =>
            update({ categoryId: value && value !== ALL ? value : undefined })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {options.categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
                {c.archived ? ' (archived)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </>
  )
}

/** On a phone the filters live in a sheet, so the list starts near the top. */
export function FilterSheet({
  filters,
  options,
  update,
  total,
}: Controls & Readonly<{ total: number }>) {
  const count = [
    filters.from,
    filters.to,
    filters.accountId,
    filters.categoryId,
  ].filter(Boolean).length

  return (
    <Drawer>
      <DrawerTrigger className="h-11 flex-1 gap-2">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M4 7h16M7 12h10M10 17h4" />
        </svg>
        Filters{count > 0 ? ` · ${count}` : ''}
      </DrawerTrigger>
      <DrawerBackdrop />
      <DrawerContent>
        <div data-slot="grip" aria-hidden="true" />
        <DrawerTitle>Filters</DrawerTitle>
        <div className="flex flex-col gap-4">
          <FilterFields filters={filters} options={options} update={update} />
        </div>
        <div className="flex gap-2">
          {count > 0 ? (
            <Button
              className="flex-1"
              onClick={() =>
                update({
                  from: undefined,
                  to: undefined,
                  accountId: undefined,
                  categoryId: undefined,
                })
              }
            >
              Clear
            </Button>
          ) : null}
          <DrawerClose data-variant="solid" className="flex-1">
            Show {total} {total === 1 ? 'result' : 'results'}
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
