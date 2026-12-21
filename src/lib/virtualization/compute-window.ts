/**
 * Pure windowing math for fixed-height rows. No React or DOM dependencies.
 *
 * Given how far a list is scrolled and how tall its viewport is, returns the
 * slice of rows that needs to exist in the DOM plus the spacer heights that
 * stand in for the rows that were skipped, so scroll height stays correct.
 */
export interface WindowInput {
  count: number
  rowHeight: number
  scrollTop: number
  viewportHeight: number
  /** Extra rows rendered above and below the viewport. */
  overscan?: number
}

export interface WindowRange {
  /** First rendered index (inclusive). */
  start: number
  /** Last rendered index (exclusive). */
  end: number
  /** Height of the spacer that replaces rows [0, start). */
  padTop: number
  /** Height of the spacer that replaces rows [end, count). */
  padBottom: number
  totalHeight: number
}

export function computeWindow({
  count,
  rowHeight,
  scrollTop,
  viewportHeight,
  overscan = 5,
}: WindowInput): WindowRange {
  const totalHeight = Math.max(0, count) * rowHeight
  if (count <= 0 || rowHeight <= 0) {
    return { start: 0, end: 0, padTop: 0, padBottom: 0, totalHeight: 0 }
  }

  const maxScroll = Math.max(0, totalHeight - viewportHeight)
  const top = Math.min(Math.max(0, scrollTop), maxScroll)
  const firstVisible = Math.floor(top / rowHeight)
  const visibleCount = Math.ceil(Math.max(viewportHeight, rowHeight) / rowHeight) + 1

  const start = Math.max(0, firstVisible - overscan)
  const end = Math.min(count, firstVisible + visibleCount + overscan)

  return {
    start,
    end,
    padTop: start * rowHeight,
    padBottom: (count - end) * rowHeight,
    totalHeight,
  }
}

/** scrollTop that brings `index` fully into view, or null if it already is. */
export function scrollTopForIndex(
  index: number,
  rowHeight: number,
  scrollTop: number,
  viewportHeight: number,
): number | null {
  const rowTop = index * rowHeight
  const rowBottom = rowTop + rowHeight
  if (rowTop < scrollTop) return rowTop
  if (rowBottom > scrollTop + viewportHeight) return rowBottom - viewportHeight
  return null
}
