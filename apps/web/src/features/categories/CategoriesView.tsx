import { Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@ui-sdk/react/button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog'
import { Field, FieldError, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control'
import { type SyntheticEvent, useState } from 'react'

import { PageHeader } from '#/components/layout/PageHeader'
import { ArchiveSheet } from '#/components/ui/ArchiveSheet'
import { EmptyState } from '#/components/ui/EmptyState'
import { Panel } from '#/components/ui/Panel'
import { newCategoryDialog } from '#/lib/create-dialogs'
import { notify } from '#/lib/notify'
import { sheetFocus } from '#/lib/sheet-focus'

import {
  archiveCategory,
  createCategory,
  unarchiveCategory,
  type CategoryRow,
  type CategoryType,
} from './server'

const GROUPS: { type: CategoryType; title: string }[] = [
  { type: 'expense', title: 'Expense' },
  { type: 'income', title: 'Income' },
]

export function CategoriesView({
  categories,
}: Readonly<{ categories: CategoryRow[] }>) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Label what money was for."
        actions={<NewCategoryDialog />}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {GROUPS.map(({ type, title }) => {
          const rows = categories.filter((c) => c.type === type)
          return (
            <Panel key={type} title={title}>
              {rows.length === 0 ? (
                <div className="p-5">
                  <EmptyState>
                    No {title.toLowerCase()} categories yet.
                  </EmptyState>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {rows.map((category) => (
                    <CategoryItem key={category.id} category={category} />
                  ))}
                </ul>
              )}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}

function CategoryItem({ category }: Readonly<{ category: CategoryRow }>) {
  const router = useRouter()
  const archive = useServerFn(archiveCategory)
  const unarchive = useServerFn(unarchiveCategory)
  const [error, setError] = useState<string | null>(null)

  const fail = (err: unknown) =>
    setError(err instanceof Error ? err.message : 'Something went wrong')
  const change = (archiving: boolean) =>
    (archiving
      ? archive({ data: { id: category.id } })
      : unarchive({ data: { id: category.id } })
    ).then(() => router.invalidate({ sync: true }))

  // Returning the promise keeps the button pending until the change lands.
  const toggle = () => {
    setError(null)
    const archiving = !category.archived
    return change(archiving)
      .then(() =>
        archiving
          ? notify('Category archived', {
              action: {
                label: 'Undo',
                onAction: () => void change(false).catch(fail),
              },
            })
          : notify('Category restored'),
      )
      .catch(fail)
  }

  return (
    <li className="relative flex items-center gap-3 px-4 py-2 transition-colors hover:bg-muted/40 sm:px-5">
      <div className="min-w-0 flex-1">
        <Link
          to="/transactions"
          search={{ categoryId: category.id }}
          className={`block truncate text-sm font-medium no-underline after:absolute after:inset-0 ${
            category.archived ? 'text-subtle' : ''
          }`}
        >
          {category.name}
          {category.archived ? (
            <span className="ml-2 text-xs font-normal">archived</span>
          ) : null}
        </Link>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <ArchiveSheet
        name={category.name}
        archived={category.archived}
        onConfirm={toggle}
        restoreNote="It shows up when you record a transaction again."
        archiveNote="It's hidden when you record new transactions. Existing transactions keep it, and you can restore it any time."
      />
    </li>
  )
}

function NewCategoryDialog() {
  return (
    <Dialog presentation="auto" controller={newCategoryDialog}>
      {/* On a phone the tab bar's round button opens this instead. */}
      <DialogTrigger
        className="max-md:hidden"
        render={<Button data-variant="solid" />}
      >
        New category
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent
        initialFocus={sheetFocus()}
        className="gap-3 p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
      >
        <div className="flex flex-col gap-1">
          <DialogTitle>New category</DialogTitle>
          <DialogDescription>
            Group income or spending, such as Salary or Groceries.
          </DialogDescription>
        </div>
        <CategoryForm onCreated={() => newCategoryDialog.close()} />
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({ onCreated }: Readonly<{ onCreated: () => void }>) {
  const router = useRouter()
  const create = useServerFn(createCategory)
  const [name, setName] = useState('')
  const [type, setType] = useState<CategoryType>('expense')
  const [error, setError] = useState<string | null>(null)

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      await create({ data: { name, type } })
      // Close first, so the sheet slides away on its own, then refresh behind it.
      onCreated()
      await router.invalidate({ sync: true })
      notify('Category created')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={submit} className="touch-form flex flex-col gap-4">
      <Field name="type">
        <FieldLabel>Type</FieldLabel>
        <SegmentedControl
          aria-label="Type"
          value={type}
          onValueChange={(value) => {
            if (value === 'income' || value === 'expense') setType(value)
          }}
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="expense">Expense</SegmentedControlItem>
          <SegmentedControlItem value="income">Income</SegmentedControlItem>
        </SegmentedControl>
      </Field>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input
          value={name}
          onValueChange={setName}
          required
          maxLength={100}
          placeholder="Groceries"
        />
        <FieldError />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 max-sm:flex-col-reverse">
        <DialogClose type="button" className="max-sm:h-11">
          Cancel
        </DialogClose>
        <Button type="submit" data-variant="solid" className="max-sm:h-11">
          Create category
        </Button>
      </div>
    </form>
  )
}
