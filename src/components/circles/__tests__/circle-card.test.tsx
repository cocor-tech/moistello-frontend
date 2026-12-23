import React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import type { Circle } from "@types"
import { CircleCard } from "../circle-card"

const baseCircle: Circle = {
  id: "circle-1",
  name: "Lagos Savings Syndicate",
  circleType: "public",
  payoutType: "random",
  contributionAmount: 250,
  currency: "USDC",
  frequency: "weekly",
  maxMembers: 5,
  memberCount: 3,
  status: "active",
  currentRound: 2,
  organizerId: "user-1",
  createdAt: "2026-01-01T00:00:00.000Z",
}

describe("CircleCard", () => {
  it("renders circle name, amount, frequency, and member counts correctly", () => {
    render(<CircleCard circle={baseCircle} />)

    expect(screen.getByText("Lagos Savings Syndicate")).toBeDefined()
    expect(screen.getByText("250 USDC")).toBeDefined()
    expect(screen.getByText("Weekly")).toBeDefined()
    expect(screen.getByText("3/5 members")).toBeDefined()
    expect(screen.getByText("Round 2/5")).toBeDefined()
  })

  it("renders circle type badge and payout type badge", () => {
    render(<CircleCard circle={{ ...baseCircle, circleType: "community", payoutType: "auction" }} />)

    expect(screen.getByText("community")).toBeDefined()
    expect(screen.getByText("Auction")).toBeDefined()
  })

  it("renders MoiScore badge when minMoiScore is present and greater than 0", () => {
    const { rerender } = render(
      <CircleCard circle={{ ...baseCircle, minMoiScore: 650 }} />
    )

    expect(screen.getByText("650+")).toBeDefined()

    rerender(<CircleCard circle={{ ...baseCircle, minMoiScore: 0 }} />)
    expect(screen.queryByText(/\+/)).toBeNull()
  })

  it("invokes onClick handler when clicked", async () => {
    const handleClick = vi.fn()
    render(<CircleCard circle={baseCircle} onClick={handleClick} />)

    const cardTitle = screen.getByText("Lagos Savings Syndicate")
    const cardContainer = cardTitle.closest("[class*='cursor-pointer']") || cardTitle
    fireEvent.click(cardContainer)

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it("handles edge case with missing memberCount gracefully", () => {
    render(
      <CircleCard
        circle={{
          ...baseCircle,
          memberCount: undefined as unknown as number,
        }}
      />
    )

    expect(screen.getByText("0/5 members")).toBeDefined()
  })
})
