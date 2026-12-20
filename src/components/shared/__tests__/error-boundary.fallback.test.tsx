import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ErrorBoundary } from "../error-boundary"

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }))
import { logger } from "@/lib/logger"

/** Throws while `shouldThrow.current` is true; lets a test "fix" the child. */
const shouldThrow = { current: true }
function Flaky() {
  if (shouldThrow.current) throw new Error("Failed to load circle data")
  return <p>Recovered content</p>
}

beforeEach(() => {
  shouldThrow.current = true
  // React logs caught render errors; keep the test output clean.
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("ErrorBoundary fallback UI", () => {
  it("replaces the throwing child with the default fallback and error message", () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )

    expect(screen.queryByText("Recovered content")).toBeNull()
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument()
    expect(screen.getByText("Failed to load circle data")).toBeInTheDocument()
  })

  it("renders recovery controls: a retry button and a dashboard link", () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )

    expect(screen.getByRole("button", { name: /try again/i })).toBeEnabled()
    expect(screen.getByRole("link", { name: /go to dashboard/i })).toHaveAttribute("href", "/dashboard")
  })

  it("falls back to a generic message when the error has none", () => {
    function Silent(): never {
      throw new Error("")
    }
    render(
      <ErrorBoundary>
        <Silent />
      </ErrorBoundary>,
    )
    expect(screen.getByText("An unexpected error occurred. Please try again.")).toBeInTheDocument()
  })

  it("logs the caught error", () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )
    expect(logger.error).toHaveBeenCalledWith(
      "ErrorBoundary caught an error:",
      expect.objectContaining({ message: "Failed to load circle data" }),
      expect.anything(),
    )
  })

  it("Try Again calls onRetry and re-renders the children once they stop throwing", () => {
    const onRetry = vi.fn()
    render(
      <ErrorBoundary onRetry={onRetry}>
        <Flaky />
      </ErrorBoundary>,
    )

    shouldThrow.current = false
    fireEvent.click(screen.getByRole("button", { name: /try again/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Recovered content")).toBeInTheDocument()
    expect(screen.queryByText("Something went wrong")).toBeNull()
  })

  it("shows the fallback again if the child still throws after retry", () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    )

    fireEvent.click(screen.getByRole("button", { name: /try again/i }))
    expect(screen.getByText("Something went wrong")).toBeInTheDocument()
  })

  it("renders a custom fallback instead of the default UI", () => {
    render(
      <ErrorBoundary fallback={<div role="alert">Custom fallback</div>}>
        <Flaky />
      </ErrorBoundary>,
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Custom fallback")
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull()
  })

  it("isolates the failure: siblings outside the boundary keep rendering", () => {
    function Page() {
      const [count, setCount] = useState(0)
      return (
        <>
          <button onClick={() => setCount((c) => c + 1)}>count {count}</button>
          <ErrorBoundary>
            <Flaky />
          </ErrorBoundary>
        </>
      )
    }
    render(<Page />)
    fireEvent.click(screen.getByRole("button", { name: "count 0" }))
    expect(screen.getByRole("button", { name: "count 1" })).toBeInTheDocument()
    expect(screen.getByText("Something went wrong")).toBeInTheDocument()
  })
})
