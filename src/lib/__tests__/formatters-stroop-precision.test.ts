import { describe, expect, it } from "vitest"
import { formatCurrency } from "../formatters"

/**
 * Regression coverage for #1046: sub-cent / stroop-sized amounts must not
 * round to a displayed zero, collapse distinct amounts into one string, or
 * render negative zero. One stroop is 1e-7 XLM, the smallest Stellar unit.
 */
describe("formatCurrency precision for small stroop amounts (#1046)", () => {
  it("renders one stroop and nearby XLM amounts distinctly", () => {
    expect(formatCurrency(0.0000001, "XLM")).toBe("0.0000001 XLM")
    expect(formatCurrency(0.000001, "XLM")).toBe("0.000001 XLM")
    expect(formatCurrency(0.00001, "XLM")).toBe("0.00001 XLM")
    expect(formatCurrency(0.0001, "XLM")).toBe("0.0001 XLM")
    const rendered = [1e-7, 2e-7, 1e-6, 1e-5, 1e-4].map((a) =>
      formatCurrency(a, "XLM"),
    )
    expect(new Set(rendered).size).toBe(rendered.length)
  })

  it("keeps normal XLM precision unchanged", () => {
    expect(formatCurrency(0.1234, "XLM")).toBe("0.1234 XLM")
    expect(formatCurrency(0.123456, "XLM")).toBe("0.1235 XLM")
    expect(formatCurrency(100, "XLM")).toBe("100 XLM")
  })

  it("renders sub-cent USDC amounts instead of zero", () => {
    expect(formatCurrency(0.001, "USDC")).toBe("0.001 USDC")
    expect(formatCurrency(0.0049, "USDC")).toBe("0.0049 USDC")
    expect(formatCurrency(0.0000001, "USDC")).toBe("0.0000001 USDC")
    expect(formatCurrency(100, "USDC")).toBe("100 USDC")
    expect(formatCurrency(1234.5, "USDC")).toBe("1,234.5 USDC")
  })

  it("renders sub-cent fiat amounts and keeps normal fiat unchanged", () => {
    expect(formatCurrency(0.001, "USD")).toBe("$0.001")
    expect(formatCurrency(0.0049, "USD")).toBe("$0.0049")
    expect(formatCurrency(1234.5, "USD")).toBe("$1,234.50")
    expect(formatCurrency(10, "usd")).toBe("$10.00")
  })

  it("never displays negative zero", () => {
    for (const currency of ["XLM", "USDC", "USD"]) {
      for (const amount of [-0, -1e-9, -0.00000001]) {
        expect(formatCurrency(amount, currency)).not.toMatch(/-0(\.0+)?\b/)
        expect(formatCurrency(amount, currency)).not.toContain("-")
      }
    }
    expect(formatCurrency(-0.001, "USDC")).toBe("-0.001 USDC")
    expect(formatCurrency(-0.0000001, "XLM")).toBe("-0.0000001 XLM")
  })

  it("is stable across locales for tiny amounts", () => {
    expect(formatCurrency(0.0000001, "XLM", "en-US")).toBe("0.0000001 XLM")
    expect(formatCurrency(0.0000001, "XLM", "de-DE")).toBe("0,0000001 XLM")
    expect(formatCurrency(0.001, "USDC", "de-DE")).toBe("0,001 USDC")
    // Repeated calls are deterministic.
    expect(formatCurrency(0.0000001, "XLM")).toBe(
      formatCurrency(0.0000001, "XLM"),
    )
  })

  it("handles zero and below-stroop boundary amounts", () => {
    expect(formatCurrency(0, "XLM")).toBe("0 XLM")
    expect(formatCurrency(0, "USDC")).toBe("0 USDC")
    expect(formatCurrency(0, "USD")).toBe("$0.00")
    // Below half a stroop there is nothing representable at 7 digits;
    // it rounds to a plain (unsigned) zero rather than "-0".
    expect(formatCurrency(0.00000001, "XLM")).toBe("0 XLM")
    expect(formatCurrency(-0.00000001, "XLM")).toBe("0 XLM")
  })
})
