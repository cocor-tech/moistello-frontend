import { describe, expect, it } from "vitest"
import { createLatestRequestTracker, quoteInputKey } from "../latest-request"

describe("createLatestRequestTracker", () => {
  it("treats only the newest request for the current input as current", () => {
    const t = createLatestRequestTracker()
    const first = t.begin("10")
    const second = t.begin("25")
    expect(t.isCurrent(first, "25")).toBe(false)
    expect(t.isCurrent(second, "25")).toBe(true)
  })

  it("rejects the newest request once the input has changed", () => {
    const t = createLatestRequestTracker()
    const tag = t.begin("10")
    expect(t.isCurrent(tag, "100")).toBe(false)
    expect(t.isLatest(tag)).toBe(true)
  })

  it("invalidate supersedes in-flight requests", () => {
    const t = createLatestRequestTracker()
    const tag = t.begin("10")
    t.invalidate()
    expect(t.isLatest(tag)).toBe(false)
  })
})

describe("quoteInputKey", () => {
  it("normalises whitespace and nullish parts", () => {
    expect(quoteInputKey("USDC", " 10 ", null, undefined)).toBe("USDC|10||")
  })
})
