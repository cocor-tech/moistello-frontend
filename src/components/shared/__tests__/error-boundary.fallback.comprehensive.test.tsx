import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ErrorBoundary } from "../error-boundary"

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }))
import { logger } from "@/lib/logger"

const shouldThrow = { current: true }
function ThrowingChild() {
  if (shouldThrow.current) {
    throw new Error("Database connection timeout: db_host_internal_123 password=secret")
  }
  return <div data-testid="recovered-content">Recovered Successfully</div>
}

beforeEach(() => {
  shouldThrow.current = true
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("ErrorBoundary Fallback and Recovery Coverage", () => {
  it("renders a throwing child component and displays the fallback UI", () => {
    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>
    )

    expect(screen.queryByTestId("recovered-content")).toBeNull()
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument()
  })

  it("asserts fallback message and recovery controls (retry button and dashboard link)", () => {
    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>
    )

    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /go to dashboard/i })).toHaveAttribute("href", "/dashboard")
  })

  it("ensures recovery action works via retry button when component stops throwing", () => {
    const onRetry = vi.fn()
    render(
      <ErrorBoundary onRetry={onRetry}>
        <ThrowingChild />
      </ErrorBoundary>
    )

    expect(screen.getByText("Something went wrong")).toBeInTheDocument()

    shouldThrow.current = false
    fireEvent.click(screen.getByRole("button", { name: /try again/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId("recovered-content")).toBeInTheDocument()
    expect(screen.queryByText("Something went wrong")).toBeNull()
  })

  it("asserts no sensitive error details leak to the fallback UI", () => {
    function SensitiveThrower(): never {
      throw new Error("Internal SQL state 08001 connection failed for user root with password secret_db_password_xyz")
    }

    render(
      <ErrorBoundary>
        <SensitiveThrower />
      </ErrorBoundary>
    )

    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument()
    expect(screen.queryByText(/secret_db_password_xyz/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Internal SQL state 08001/i)).not.toBeInTheDocument()
  })
})
