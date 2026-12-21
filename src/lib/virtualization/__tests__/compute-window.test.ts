import { describe, expect, it } from "vitest"
import { computeWindow, scrollTopForIndex } from "../compute-window"

describe("computeWindow", () => {
  it("returns an empty range for an empty list", () => {
    expect(computeWindow({ count: 0, rowHeight: 40, scrollTop: 0, viewportHeight: 400 })).toEqual({
      start: 0, end: 0, padTop: 0, padBottom: 0, totalHeight: 0,
    })
  })

  it("covers the viewport plus overscan and preserves total height", () => {
    const r = computeWindow({ count: 1000, rowHeight: 40, scrollTop: 4000, viewportHeight: 400, overscan: 2 })
    expect(r.start).toBe(98)
    expect(r.end).toBe(113)
    expect(r.padTop + (r.end - r.start) * 40 + r.padBottom).toBe(r.totalHeight)
  })

  it("clamps scroll positions past the end", () => {
    const r = computeWindow({ count: 100, rowHeight: 40, scrollTop: 1e9, viewportHeight: 400, overscan: 0 })
    expect(r.end).toBe(100)
    expect(r.padBottom).toBe(0)
  })
})

describe("scrollTopForIndex", () => {
  it("returns null when the row is already visible", () => {
    expect(scrollTopForIndex(2, 40, 0, 400)).toBeNull()
  })
  it("scrolls up or down just enough", () => {
    expect(scrollTopForIndex(0, 40, 200, 400)).toBe(0)
    expect(scrollTopForIndex(20, 40, 0, 400)).toBe(440)
  })
})
