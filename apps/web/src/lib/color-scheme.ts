import { createColorScheme, createLocalStorage } from '@ui-sdk/core'

/** The header's surface colour in each scheme (--ui-background in theme.css). */
export const THEME_COLORS = { light: '#ffffff', dark: '#131315' } as const

/** The status-bar colour for a resolved scheme; unknown until the device's is known. */
export function themeColorOf(resolved: string): string | undefined {
  return resolved === 'light' || resolved === 'dark'
    ? THEME_COLORS[resolved]
    : undefined
}

/** Writes the colour for a resolved scheme into every theme-color tag. */
function applyThemeColor({ resolved }: { resolved: string }) {
  const color = themeColorOf(resolved)
  if (!color) return
  for (const tag of document.querySelectorAll('meta[name="theme-color"]')) {
    tag.setAttribute('content', color)
  }
}

/**
 * Keeps the browser's status bar and address bar matching the page. The
 * theme-color tags in the head follow the device's scheme; this also follows a
 * saved or newly chosen light or dark. Returns a function that stops it.
 */
export function syncThemeColor(): () => void {
  // subscribe reports changes only, and the saved choice may already have been
  // restored by now, so apply what is current first.
  applyThemeColor(colorScheme.get())
  return colorScheme.subscribe(applyThemeColor)
}

/** Light, dark or the system's, remembered between visits and set on <html>. */
export const colorScheme = createColorScheme({
  storage: createLocalStorage('color-scheme'),
  global: true,
})
