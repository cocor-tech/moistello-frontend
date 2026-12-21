import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { RoundContributionsTable } from "./round-contributions-table"
import type { Contribution } from "@/types"

function makeContributions(count: number): Contribution[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `c-${i}`,
    circleId: "circle",
    userId: `user${String(i).padStart(6, "0")}xx`,
    roundNumber: 1,
    amount: 10,
    status: "confirmed",
    onTime: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  }))
}

const bodyRows = (container: HTMLElement) =>
  container.querySelectorAll("tbody tr:not([aria-hidden])")

describe("RoundContributionsTable windowing", () => {
  it("renders all rows for a small round", () => {
    const { container } = render(
      <RoundContributionsTable roundNumber={1} contributions={makeContributions(10)} currency="USDC" />,
    )
    expect(bodyRows(container)).toHaveLength(10)
  })

  it("keeps the DOM row count bounded for thousands of contributions", () => {
    const { container } = render(
      <RoundContributionsTable roundNumber={1} contributions={makeContributions(3000)} currency="USDC" />,
    )
    expect(bodyRows(container).length).toBeLessThan(40)

    const viewport = screen.getByTestId("round-contributions-window")
    viewport.scrollTop = 49 * 1500
    fireEvent.scroll(viewport)

    expect(bodyRows(container).length).toBeLessThan(40)
    expect(screen.getAllByText("user0015...").length).toBeGreaterThan(0)
    expect(screen.queryByText("user0000...")).toBeNull()
  })
})
