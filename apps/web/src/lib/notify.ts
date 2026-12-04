import { toast } from '@ui-sdk/react/toast'

type Options = Parameters<typeof toast.success>[1]

/**
 * A confirmation toast, one at a time: a new one replaces the one showing, so
 * quick repeats don't stack up on a small screen. It stays long enough to read,
 * and a little longer when it carries an Undo.
 */
export function notify(title: string, options?: Options) {
  toast.dismiss()
  return toast.success(title, {
    duration: options?.action ? 5000 : 3000,
    ...options,
  })
}
