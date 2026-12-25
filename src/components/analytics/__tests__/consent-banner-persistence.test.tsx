import { render, screen, fireEvent } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ConsentBanner } from "../consent-banner"
import { ANALYTICS_CONSENT_KEY, readAnalyticsConsent } from "@/lib/analytics/consent"

describe("ConsentBanner persistence", () => {
  const trackers = { gtag: vi.fn(), ym: vi.fn(), fetch: vi.fn() }

  beforeEach(() => {
    window.localStorage.clear()
    vi.stubGlobal("gtag", trackers.gtag)
    vi.stubGlobal("ym", trackers.ym)
    vi.stubGlobal("fetch", trackers.fetch)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("shows the banner on a first visit", () => {
    render(<ConsentBanner />)
    expect(screen.getByTestId("consent-banner")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /accept/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /decline/i })).toBeInTheDocument()
  })

  it("persists an accepted choice and is dismissed", () => {
    render(<ConsentBanner />)
    fireEvent.click(screen.getByRole("button", { name: /accept/i }))

    expect(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe("true")
    expect(readAnalyticsConsent()).toBe("granted")
    expect(screen.queryByTestId("consent-banner")).not.toBeInTheDocument()
  })

  it("persists a declined choice in the format the root layout checks", () => {
    render(<ConsentBanner />)
    fireEvent.click(screen.getByRole("button", { name: /decline/i }))

    // layout.tsx skips analytics initialisation when this value is "false".
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe("false")
    expect(screen.queryByTestId("consent-banner")).not.toBeInTheDocument()
  })

  it.each(["true", "false"])("stays hidden after a reload when the stored choice is %s", (stored) => {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, stored)

    // A fresh mount simulates a page reload reading the stored choice.
    const { unmount } = render(<ConsentBanner />)
    expect(screen.queryByTestId("consent-banner")).not.toBeInTheDocument()
    unmount()
  })

  it("shows the banner again if the stored value is unrecognised", () => {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, "maybe")
    render(<ConsentBanner />)
    expect(screen.getByTestId("consent-banner")).toBeInTheDocument()
  })

  it("makes no tracking or network calls for any choice", () => {
    const first = render(<ConsentBanner />)
    fireEvent.click(screen.getByRole("button", { name: /accept/i }))
    first.unmount()

    window.localStorage.clear()
    render(<ConsentBanner />)
    fireEvent.click(screen.getByRole("button", { name: /decline/i }))

    expect(trackers.gtag).not.toHaveBeenCalled()
    expect(trackers.ym).not.toHaveBeenCalled()
    expect(trackers.fetch).not.toHaveBeenCalled()
  })

  it("does not crash when storage is unavailable", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })

    render(<ConsentBanner />)
    expect(screen.getByTestId("consent-banner")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /decline/i }))
    expect(screen.queryByTestId("consent-banner")).not.toBeInTheDocument()

    getItem.mockRestore()
    setItem.mockRestore()
  })
})
