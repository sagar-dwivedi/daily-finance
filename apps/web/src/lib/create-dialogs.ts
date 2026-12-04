import { createDialogController } from '@ui-sdk/react/dialog'

/**
 * The "New …" dialogs, opened from code so the phone's round tab-bar button can
 * start one from outside the page it belongs to.
 */
export const newAccountDialog = createDialogController()
export const newCategoryDialog = createDialogController()
