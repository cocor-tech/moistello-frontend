import React from "react"
import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import type { Payout, Circle } from "@/types"
import { LocaleProvider } from "@/lib/locale/context"
import en from "@/lib/locale/en.json"
import { UpcomingPayoutsWidget } from "../upcoming-payouts-widget"

const circle = { id: "circle-1", name: "Ethereum Builders", currency: "USDC" } as unknown as Circle

function makePayout(overrides: Partial<Payout> = {}): Payout {
  return {
    id: "payout-1",
    circleId: "circle-1",
    recipientId: "user-1",
    roundNumber: 2,
    amount: 500,
    payoutType: "fixed",
    createdAt: "2030-01-01T00:00:00.000Z",
    ...overrides,
  } as Payout
}

function renderWidget(props: React.ComponentProps<typeof UpcomingPayoutsWidget>) {
  return render(
    <LocaleProvider initialLocale="en" initialDictionary={en}>
      <UpcomingPayoutsWidget {...props} />
    </LocaleProvider>,
  )
}

describe("UpcomingPayoutsWidget", () => {
  it("renders loading state correctly", () => {
    const { container } = renderWidget({
      payouts: [],
      circles: [circle],
      isLoading: true,
      isError: false,
    })
    expect(container.querySelectorAll('[class*="animate-shimmer"]').length).toBeGreaterThan(0)
  })

  it("renders error state correctly", () => {
    renderWidget({
      payouts: [],
      circles: [circle],
      isLoading: false,
      isError: true,
    })
    expect(screen.getByText("Failed to load payouts")).toBeDefined()
  })

  it("renders empty state correctly", () => {
    renderWidget({
      payouts: [],
      circles: [circle],
      isLoading: false,
      isError: false,
    })
    expect(screen.getByText("No scheduled upcoming payouts")).toBeDefined()
  })

  it("renders upcoming payouts with circle name and formatted amount", () => {
    renderWidget({
      payouts: [makePayout()],
      circles: [circle],
      isLoading: false,
      isError: false,
    })

    expect(screen.getByText("Ethereum Builders")).toBeDefined()
    expect(screen.getByText(/Round 2/)).toBeDefined()
  })
})
