import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'
import { useRef } from 'react'

/**
 * One line of text that shows its full text in a tooltip, only when it is
 * cut off. ui-sdk styles every tooltip trigger as a button, so that is reset.
 */
export function TruncatedText({
  text,
  className,
}: Readonly<{ text: string; className?: string }>) {
  const inner = useRef<HTMLSpanElement>(null)

  return (
    <Tooltip
      type="label"
      onOpenChange={(open, details) => {
        const el = inner.current
        if (open && el && el.scrollWidth <= el.clientWidth) details.cancel()
      }}
    >
      <TooltipTrigger
        render={
          <p
            className={`block h-auto cursor-[inherit] border-0 bg-transparent p-0 select-text hover:bg-transparent ${className ?? ''}`}
          />
        }
      >
        <span ref={inner} className="block truncate">
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  )
}
