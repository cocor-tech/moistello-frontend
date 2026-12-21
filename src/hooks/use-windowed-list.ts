"use client"

import { useCallback, useEffect, useMemo, useState, type UIEvent } from "react"
import { computeWindow, scrollTopForIndex } from "@/lib/virtualization/compute-window"

/** Lists at or below this size render every row; windowing only pays off for long lists. */
export const WINDOWING_THRESHOLD = 50

export interface UseWindowedListOptions {
  count: number
  /** Fixed height of each row in px (include any gap between rows). */
  rowHeight: number
  /** Max height of the scroll viewport in px. Used before the DOM is measured. */
  viewportHeight: number
  overscan?: number
  /** Render all rows when count <= threshold. */
  threshold?: number
}

/**
 * Windowing for long, fixed-row-height lists: only the rows near the viewport
 * are mounted, with spacer elements standing in for the rest. Short lists
 * (<= threshold) are returned untouched so they keep their natural layout.
 */
export function useWindowedList<T extends HTMLElement = HTMLDivElement>({
  count,
  rowHeight,
  viewportHeight,
  overscan = 5,
  threshold = WINDOWING_THRESHOLD,
}: UseWindowedListOptions) {
  // Callback ref (stored in state) so the scroll container is never read during render.
  const [container, setViewport] = useState<T | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [measuredHeight, setMeasuredHeight] = useState(0)
  const enabled = count > threshold

  useEffect(() => {
    if (!enabled || !container || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => setMeasuredHeight(container.clientHeight))
    observer.observe(container)
    return () => observer.disconnect()
  }, [enabled, container])

  const height = measuredHeight > 0 ? measuredHeight : viewportHeight

  const range = useMemo(
    () =>
      enabled
        ? computeWindow({ count, rowHeight, scrollTop, viewportHeight: height, overscan })
        : { start: 0, end: count, padTop: 0, padBottom: 0, totalHeight: count * rowHeight },
    [enabled, count, rowHeight, scrollTop, height, overscan],
  )

  const onScroll = useCallback((e: UIEvent<T>) => {
    setScrollTop(e.currentTarget.scrollTop)
  }, [])

  /** Scrolls the minimum amount needed to bring `index` into the window. */
  const scrollToIndex = useCallback(
    (index: number) => {
      if (!enabled || !container) return
      const next = scrollTopForIndex(index, rowHeight, container.scrollTop, height)
      if (next === null) return
      container.scrollTo?.({ top: next })
      setScrollTop(next)
    },
    [enabled, container, rowHeight, height],
  )

  return { enabled, setViewport, onScroll, scrollToIndex, ...range }
}
