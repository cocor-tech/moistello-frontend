import React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import en from "@/lib/locale/en.json"
import fr from "@/lib/locale/fr.json"
import { LocaleProvider, useTranslate } from "@/lib/locale/context"
import { DashboardContent } from "../dashboard-content"

vi.mock("@/lib/api-client", () => ({
  get: vi.fn().mockResolvedValue({
    data: { circles: [], contributions: [], payouts: [] },
  }),
}))

function LocaleToggle() {
  const { setLocale } = useTranslate()
  return (
    <button type="button" onClick={() => setLocale("fr")}>
      switch-fr
    </button>
  )
}

describe("DashboardContent locale switching", () => {
  const originalFetch = globalThis.fetch
  const originalResizeObserver = globalThis.ResizeObserver

  afterEach(() => {
    globalThis.fetch = originalFetch
    globalThis.ResizeObserver = originalResizeObserver
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it("re-renders dashboard labels when the locale changes", async () => {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => fr,
    })
    vi.stubGlobal("fetch", fetchMock)

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en" initialDictionary={en}>
          <LocaleToggle />
          <DashboardContent />
        </LocaleProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument()
    expect(screen.getByText(en["dash.description"])).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "switch-fr" }))

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Tableau de bord" })).toBeInTheDocument(),
    )
    expect(screen.getByText(fr["dash.description"])).toBeInTheDocument()
    expect(screen.getByText(fr["dash.upcomingPayouts"])).toBeInTheDocument()
    expect(screen.getByText(fr["dash.savingsProgress"])).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith("/locale/fr.json")
  })
})
