import { Button } from '@ui-sdk/react/button'
import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@ui-sdk/react/menu'
import { usePreference } from '@ui-sdk/react/preferences'
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'

import { colorScheme } from '#/lib/color-scheme'

import { QUIET_BUTTON } from './nav'

const OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const

type Scheme = (typeof OPTIONS)[number]['value']

function isScheme(value: string): value is Scheme {
  return OPTIONS.some((option) => option.value === value)
}

export function ThemeMenu() {
  const { value } = usePreference(colorScheme)

  return (
    <Menu>
      <Tooltip>
        <TooltipTrigger
          render={<MenuTrigger render={<Button className={QUIET_BUTTON} />} />}
        >
          Theme
        </TooltipTrigger>
        <TooltipContent>Change the color theme</TooltipContent>
      </Tooltip>
      <MenuContent>
        <MenuRadioGroup
          value={value}
          onValueChange={(next) => {
            if (isScheme(next)) colorScheme.set(next, { reason: 'item-press' })
          }}
        >
          {OPTIONS.map((option) => (
            <MenuRadioItem key={option.value} value={option.value}>
              <MenuItemIndicator />
              {option.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
