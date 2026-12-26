import React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { ContributionChart } from "../contribution-chart"

const sampleData = [
  { label: "Jan", value: 100 },
  { label: "Feb", value: 250 },
  { label: "Mar", value: 400 },
]

describe("ContributionChart", () => {
  it("renders loading state correctly", () => {
    const { container } = render(<ContributionChart isLoading />)
    expect(container.querySelectorAll(".animate-shimmer").length).toBeGreaterThan(0)
  })

  it("renders error state and triggers onRetry callback", () => {
    const onRetry = vi.fn()
    render(<ContributionChart error="Failed to fetch" onRetry={onRetry} />)

    expect(screen.getByText("Failed to load contribution chart.")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders empty state when data array is empty", () => {
    render(<ContributionChart data={[]} />)

    expect(screen.getByText("Contribution trend")).toBeInTheDocument()
    expect(screen.getByText("No data")).toBeInTheDocument()
    expect(screen.getByText("Contributions will appear here once available.")).toBeInTheDocument()
  })

  it("renders chart data points and calculated totals successfully", () => {
    const { container } = render(<ContributionChart data={sampleData} currency="USDC" />)

    expect(screen.getByText("Contribution trend")).toBeInTheDocument()
    expect(screen.getByText("3 periods")).toBeInTheDocument()
    expect(screen.getByText("750 USDC")).toBeInTheDocument() // sum: 100 + 250 + 400 = 750
    expect(screen.getByText("400 USDC")).toBeInTheDocument() // peak: 400
    expect(container.querySelectorAll("rect")).toHaveLength(sampleData.length)
  })
})
