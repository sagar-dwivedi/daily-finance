import { beforeEach, expect, mock, test } from 'bun:test'

const calls: string[] = []
void mock.module('@ui-sdk/react/toast', () => ({
  toast: {
    dismiss: () => calls.push('dismiss'),
    success: (title: string, options: { duration: number }) =>
      calls.push(`success:${title}:${options.duration}`),
  },
}))

const { notify } = await import('./notify')

beforeEach(() => {
  calls.length = 0
})

test('replaces the toast showing instead of stacking', () => {
  notify('Saved')
  expect(calls).toEqual(['dismiss', 'success:Saved:3000'])
})

test('gives a toast with an Undo longer to be read', () => {
  notify('Archived', { action: { label: 'Undo', onAction: () => undefined } })
  expect(calls).toEqual(['dismiss', 'success:Archived:5000'])
})
