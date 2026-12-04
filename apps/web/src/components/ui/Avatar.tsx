import { Avatar as UiAvatar, AvatarFallback } from '@ui-sdk/react/avatar'

/** A round badge with the first letter of a name; the name is shown beside it. */
export function Avatar({ name }: Readonly<{ name: string }>) {
  return (
    <UiAvatar aria-hidden="true">
      <AvatarFallback>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </AvatarFallback>
    </UiAvatar>
  )
}
