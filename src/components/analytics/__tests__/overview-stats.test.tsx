import React from "react"
import { render, screen, fireEvent } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { TrendingUp, Users } from "lucide-react"

import { OverviewStats, type OverviewStat } from "../overview-stats"

const stats: OverviewStat[] = [
  {
    label: "Active Circles",
    value: "12",
    sub: "3 ending soon",
    icon: <TrendingUp data-testid="icon-circles" />,
    color: "bg-emerald-500/10",
    trend: { value: 12, label: "vs last month" },
  },
  {
    label: "Members",
    value: "248",
    icon: <Users data-testid="icon-members" />,
    color: "bg-violet-500/10",
    trend: { value: -4, label: "vs last month" },
  },
]

describe("OverviewStats", () => {
  it("renders the error state with a retry action", () => {
    const onRetry = vi.fn()
    render(<OverviewStats error="boom" onRetry={onRetry} />)

    expect(
      screen.getByText("Failed to load overview stats."),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("omits the retry button when no handler is provided", () => {
    render(<OverviewStats error="boom" />)

    expect(
      screen.getByText("Failed to load overview stats."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Retry" }),
    ).not.toBeInTheDocument()
  })

  it("shows skeletons instead of data while loading", () => {
    const { container } = render(<OverviewStats isLoading stats={stats} />)

    expect(screen.queryByText("Active Circles")).not.toBeInTheDocument()
    expect(screen.queryByText("12")).not.toBeInTheDocument()
    expect(container.querySelectorAll(".animate-shimmer").length).toBeGreaterThan(
      0,
    )
  })

  it("renders one skeleton per column while loading", () => {
    const { container: two } = render(
      <OverviewStats isLoading columns={2} />,
    )
    expect(two.querySelectorAll(".animate-shimmer").length).toBeGreaterThanOrEqual(
      2,
    )

    const { container: three } = render(
      <OverviewStats isLoading columns={3} />,
    )
    expect(
      three.querySelectorAll(".animate-shimmer").length,
    ).toBeGreaterThanOrEqual(3)
  })

  it("renders an empty state when there are no stats", () => {
    render(<OverviewStats stats={[]} />)

    expect(screen.getByText("No stats yet")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Overview statistics will appear here once data is available.",
      ),
    ).toBeInTheDocument()
  })

  it("renders every stat label, value and subtitle", () => {
    render(<OverviewStats stats={stats} />)

    expect(screen.getByText("Active Circles")).toBeInTheDocument()
    expect(screen.getByText("12")).toBeInTheDocument()
    expect(screen.getByText("3 ending soon")).toBeInTheDocument()
    expect(screen.getByText("Members")).toBeInTheDocument()
    expect(screen.getByText("248")).toBeInTheDocument()
    expect(screen.queryByText("3 ending soon")).toBeInTheDocument()
    expect(screen.queryAllByText("undefined")).toHaveLength(0)
  })

  it("renders each stat icon inside its colored tile", () => {
    const { container } = render(<OverviewStats stats={stats} />)

    expect(screen.getByTestId("icon-circles")).toBeInTheDocument()
    expect(screen.getByTestId("icon-members")).toBeInTheDocument()

    const tiles = container.querySelectorAll(".rounded-xl")
    expect(
      Array.from(tiles).some((t) => t.className.includes("bg-emerald-500/10")),
    ).toBe(true)
  })

  it("shows a positive trend with the up arrow and emerald text", () => {
    render(<OverviewStats stats={[stats[0]]} />)

    expect(screen.getByText("12%")).toBeInTheDocument()
    const trend = screen.getByText("12%").closest("span")
    expect(trend?.className).toContain("text-emerald-400")
    expect(trend?.querySelector("svg")).not.toBeNull()
  })

  it("shows a negative trend as an absolute value with the down arrow", () => {
    render(<OverviewStats stats={[stats[1]]} />)

    expect(screen.getByText("4%")).toBeInTheDocument()
    expect(screen.queryByText("-4%")).not.toBeInTheDocument()
    const trend = screen.getByText("4%").closest("span")
    expect(trend?.className).toContain("text-red-400")
  })

  it("omits the trend chip when a stat has no trend", () => {
    render(
      <OverviewStats
        stats={[
          {
            label: "Static",
            value: "1",
            icon: <TrendingUp />,
            color: "bg-slate-500/10",
          },
        ]}
      />,
    )

    expect(screen.getByText("Static")).toBeInTheDocument()
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument()
  })

  it("applies a grid class matching the requested column count", () => {
    const { container: two } = render(<OverviewStats stats={stats} columns={2} />)
    expect(two.firstElementChild?.className).toContain("grid-cols-2")

    const { container: three } = render(
      <OverviewStats stats={stats} columns={3} />,
    )
    expect(three.firstElementChild?.className).toContain("sm:grid-cols-3")

    const { container: four } = render(
      <OverviewStats stats={stats} columns={4} />,
    )
    expect(four.firstElementChild?.className).toContain("sm:grid-cols-4")
  })

  it("prefers the error state over loading and data", () => {
    render(<OverviewStats error="boom" isLoading stats={stats} />)

    expect(
      screen.getByText("Failed to load overview stats."),
    ).toBeInTheDocument()
    expect(screen.queryByText("Active Circles")).not.toBeInTheDocument()
  })
})
