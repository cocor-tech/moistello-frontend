import { render, screen, within } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import type { ReactNode } from "react"

vi.mock("@/components/layout/public-layout", () => ({
  PublicLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

import StatusPage from "../page"

describe("StatusPage data rendering", () => {
  it("renders the page heading and a row for every monitored service", () => {
    render(<StatusPage />)

    expect(screen.getByRole("heading", { level: 1, name: /system status/i })).toBeInTheDocument()
    for (const service of ["frontend", "api", "database"]) {
      expect(screen.getByRole("heading", { level: 3, name: new RegExp(`^${service}$`, "i") })).toBeInTheDocument()
    }
  })

  it("shows status, uptime and response time for each service", () => {
    render(<StatusPage />)

    const apiRow = screen.getByRole("heading", { level: 3, name: /^api$/i }).closest("div.rounded-2xl") as HTMLElement
    expect(apiRow).not.toBeNull()
    expect(within(apiRow).getByText("Response: 87ms")).toBeInTheDocument()
    expect(within(apiRow).getByText("operational")).toBeInTheDocument()
    expect(within(apiRow).getByText("99.8% uptime")).toBeInTheDocument()

    expect(screen.getAllByText("operational")).toHaveLength(3)
    expect(screen.getByText("Response: 42ms")).toBeInTheDocument()
    expect(screen.getByText("Response: 12ms")).toBeInTheDocument()
  })

  it("renders the summary banner", () => {
    render(<StatusPage />)

    expect(screen.getByText(/last checked/i)).toBeInTheDocument()
    expect(screen.getByText(/all systems operational/i)).toBeInTheDocument()
  })

  it("renders from static data without making any network request", () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)

    render(<StatusPage />)

    // The page has no loading or error branch because it never fetches: a
    // failing health endpoint cannot break it. Pin that so a future fetch
    // wiring has to add its own failure state and test.
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("does not leak raw URLs, hosts or secrets into the UI", () => {
    const { container } = render(<StatusPage />)
    const text = container.textContent ?? ""

    expect(text).not.toMatch(/https?:\/\//i)
    expect(text).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/) // IP addresses
    expect(text).not.toMatch(/localhost|supabase|postgres(ql)?:|redis:|api[_-]?key|secret|token|password|bearer/i)
    expect(container.querySelectorAll("a[href]")).toHaveLength(0)
  })
})
