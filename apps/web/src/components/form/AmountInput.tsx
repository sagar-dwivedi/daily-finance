import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@ui-sdk/react/number-input'
import type { ComponentProps } from 'react'

/**
 * A full-width rupee amount field. ui-sdk's control is a fixed 4rem box meant
 * to sit between the step buttons, so it needs them and a stretch to look right.
 */
export function AmountInput(props: ComponentProps<typeof NumberInput>) {
  return (
    <NumberInput step={0.01} {...props}>
      <NumberInputGroup className="w-full">
        <NumberInputDecrement aria-label="Decrease" />
        <NumberInputControl
          className="min-w-0 flex-1 px-3 text-left max-sm:text-xl"
          placeholder="0.00"
        />
        <NumberInputIncrement aria-label="Increase" />
      </NumberInputGroup>
    </NumberInput>
  )
}
