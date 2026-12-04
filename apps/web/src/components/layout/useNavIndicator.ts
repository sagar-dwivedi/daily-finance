import { type RefObject, useLayoutEffect } from 'react'

/**
 * Puts the nav's highlight under the current link and lets it glide when the
 * page changes. It measures the link and hands the numbers to the stylesheet
 * as variables, so React doesn't re-render for a highlight. Until the first
 * measurement the current link draws its own highlight (see styles.css).
 */
export function useNavIndicator(box: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return undefined
    const place = () => {
      const link = el.querySelector<HTMLElement>('a[data-status="active"]')
      if (!link) {
        el.removeAttribute('data-ready')
        return
      }
      const outer = el.getBoundingClientRect()
      const inner = link.getBoundingClientRect()
      el.style.setProperty('--nav-x', `${inner.left - outer.left}px`)
      el.style.setProperty('--nav-y', `${inner.top - outer.top}px`)
      el.style.setProperty('--nav-w', `${inner.width}px`)
      el.style.setProperty('--nav-h', `${inner.height}px`)
      el.setAttribute('data-ready', '')
    }
    place()
    // Only glide after the first placement, so it doesn't slide in from the
    // left edge on load.
    const frame = requestAnimationFrame(() => el.setAttribute('data-glide', ''))
    // The router marks the current link with data-status; follow it, a resize,
    // and a late web font.
    const status = new MutationObserver(place)
    status.observe(el, {
      attributes: true,
      attributeFilter: ['data-status'],
      subtree: true,
    })
    const size = new ResizeObserver(place)
    size.observe(el)
    void document.fonts.ready.then(place)
    return () => {
      cancelAnimationFrame(frame)
      status.disconnect()
      size.disconnect()
    }
  }, [box])
}
