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
import { toast } from '@ui-sdk/react/toast'
import { type SyntheticEvent, useState } from 'react'

import { PageHeader } from '#/components/layout/PageHeader'
import { EmptyState } from '#/components/ui/EmptyState'
import { Panel } from '#/components/ui/Panel'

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
        description="Label what money was for. Archived categories keep their history."
        actions={<NewCategoryDialog />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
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

  // Returning the promise keeps the button pending until the change lands.
  const toggle = () => {
    setError(null)
    const change = category.archived
      ? unarchive({ data: { id: category.id } })
      : archive({ data: { id: category.id } })
    return change
      .then(() => router.invalidate({ sync: true }))
      .then(() =>
        toast(category.archived ? 'Category restored' : 'Category archived'),
      )
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      })
  }

  return (
    <li className="flex items-center justify-between gap-4 px-5 py-3">
      <div className="min-w-0">
        <Link
          to="/transactions"
          search={{ categoryId: category.id }}
          className={`block truncate text-sm font-medium no-underline hover:underline ${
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
      <Button onClick={toggle}>
        {category.archived ? 'Unarchive' : 'Archive'}
      </Button>
    </li>
  )
}

function NewCategoryDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button data-variant="solid" />}>
        New category
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>New category</DialogTitle>
          <DialogDescription>
            Group income or spending, such as Salary or Groceries.
          </DialogDescription>
        </div>
        <CategoryForm onCreated={() => setOpen(false)} />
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
      await router.invalidate({ sync: true })
      toast('Category created')
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-5">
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
      <div className="flex justify-end gap-2">
        <DialogClose type="button">Cancel</DialogClose>
        <Button type="submit" data-variant="solid">
          Create category
        </Button>
      </div>
    </form>
  )
}
