import { expect, test } from 'bun:test'

import { THEME_COLORS, themeColorOf } from './color-scheme'

test('a resolved scheme maps to its status-bar colour', () => {
  expect(themeColorOf('light')).toBe(THEME_COLORS.light)
  expect(themeColorOf('dark')).toBe(THEME_COLORS.dark)
})

test('an unknown scheme leaves the colour alone', () => {
  expect(themeColorOf('unknown')).toBeUndefined()
})
