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

import { QUIET_BUTTON } from '#/components/layout/nav'

/**
 * The "⋯" button on a list row and the confirmation it opens: a sheet on a
 * phone, a dialog on a wide screen. `onConfirm` runs once the sheet starts closing.
 */
export function ArchiveSheet({
  name,
  archived,
  onConfirm,
  archiveNote,
  restoreNote,
}: Readonly<{
  name: string
  archived: boolean
  onConfirm: () => unknown
  archiveNote: string
  restoreNote: string
}>) {
  const verb = archived ? 'Restore' : 'Archive'
  return (
    <Dialog presentation="auto">
      <DialogTrigger
        aria-label={`${verb} ${name}`}
        render={
          <Button
            className={`relative z-10 size-11 shrink-0 px-0 sm:size-9 ${QUIET_BUTTON}`}
          />
        }
      >
        <MoreIcon />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="items-center pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-full bg-muted text-subtle"
        >
          {archived ? <RestoreIcon /> : <ArchiveIcon />}
        </span>
        <div className="flex flex-col gap-1">
          <DialogTitle className="text-lg wrap-break-word">
            {verb} {name}?
          </DialogTitle>
          <DialogDescription>
            {archived ? restoreNote : archiveNote}
          </DialogDescription>
        </div>
        <div className="flex w-full flex-col gap-2">
          <DialogClose
            data-variant="solid"
            className="h-11"
            onClick={() => void onConfirm()}
          >
            {verb}
          </DialogClose>
          <DialogClose className="h-11">Cancel</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ArchiveIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4" />
    </svg>
  )
}

function RestoreIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-5"
    >
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  )
}
