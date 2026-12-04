import { createColorScheme, createLocalStorage } from '@ui-sdk/core'

/** Light, dark or the system's, remembered between visits and set on <html>. */
export const colorScheme = createColorScheme({
  storage: createLocalStorage('color-scheme'),
  global: true,
})
