/**
 * Where focus starts when a "new" sheet opens. On a touch screen it is the
 * sheet itself: focusing a field would open the keyboard while the sheet is
 * still sliding up, and the screen jumps. Elsewhere it is the first field.
 */
export function sheetFocus(): 'content' | 'auto' {
  return typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches
    ? 'content'
    : 'auto'
}
