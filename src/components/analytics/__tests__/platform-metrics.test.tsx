import React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { Globe, Users, DollarSign, Shield } from "lucide-react"
import { PlatformMetrics, type PlatformMetricItem } from "../platform-metrics"

const mockMetrics: PlatformMetricItem[] = [
  {
    label: "Active Users",
    value: "1,234",
    sub: "+12% this month",
    icon: <Users className="h-5 w-5 text-aurora-violet" />,
    color: "bg-aurora-violet/10",
    trend: { value: 12, label: "vs last month" },
  },
  {
    label: "Total Volume",
    value: "$50,000",
    sub: "USDC",
    icon: <DollarSign className="h-5 w-5 text-emerald-400" />,
    color: "bg-emerald-400/10",
    trend: { value: -5, label: "vs last week" },
  },
]

describe("PlatformMetrics", () => {
  it("renders loading skeletons when isLoading is true", () => {
    const { container } = render(<PlatformMetrics isLoading columns={4} />)
    expect(container.querySelectorAll(".animate-shimmer").length).toBeGreaterThan(0)
  })

  it("renders error state and handles retry click", () => {
    const onRetry = vi.fn()
    render(<PlatformMetrics error="Failed to load" onRetry={onRetry} />)

    expect(screen.getByText("Failed to load platform metrics.")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders empty state when metrics array is empty", () => {
    render(<PlatformMetrics metrics={[]} />)

    expect(screen.getByText("No metrics yet")).toBeInTheDocument()
    expect(
      screen.getByText("Platform metrics will appear here once data is available."),
    ).toBeInTheDocument()
  })

  it("renders metrics items correctly with trends and values", () => {
    render(<PlatformMetrics metrics={mockMetrics} columns={2} />)

    expect(screen.getByText("ACTIVE USERS")).toBeInTheDocument()
    expect(screen.getByText("1,234")).toBeInTheDocument()
    expect(screen.getByText("+12%this month" as any)).toBeInTheDocument() // text split or combined

    expect(screen.getByText("TOTAL VOLUME")).toBeInTheDocument()
    expect(screen.getByText("$50,000")).toBeInTheDocument()
    expect(screen.getByText("USDC")).toBeInTheDocument()
  })
})
