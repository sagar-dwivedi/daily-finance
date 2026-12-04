import { Button } from '@ui-sdk/react/button'
import { usePreference } from '@ui-sdk/react/preferences'
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'

import { colorScheme } from '#/lib/color-scheme'

import { QUIET_BUTTON } from './nav'

const ICON_PROPS = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'size-5',
} as const

/**
 * Cross-fades the whole page while the theme changes, using the browser's view
 * transitions. Without them, or with reduced motion on, it just switches.
 */
function fade(change: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || !document.startViewTransition) {
    change()
    return
  }
  document.startViewTransition(change)
}

/** One press flips between light and dark; matching the device goes back to System. */
export function ThemeToggle() {
  // Subscribing keeps the device's scheme up to date for the toggle.
  const { system, resolved } = usePreference(colorScheme)

  return (
    <Tooltip>
      <TooltipTrigger
        aria-label="Toggle theme"
        render={
          <Button
            className={`size-9 px-0 ${QUIET_BUTTON}`}
            onClick={(event) => {
              const next = resolved === 'dark' ? 'light' : 'dark'
              fade(() =>
                colorScheme.set(next === system ? 'system' : next, {
                  reason: 'toggle-press',
                  event: event.nativeEvent,
                }),
              )
            }}
          />
        }
      >
        <svg {...ICON_PROPS} data-theme-icon="sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
        </svg>
        <svg {...ICON_PROPS} data-theme-icon="moon">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      </TooltipTrigger>
      <TooltipContent>Switch between light and dark</TooltipContent>
    </Tooltip>
  )
}
