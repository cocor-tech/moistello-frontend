import React from "react"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { TierCard } from "../tier-card"

/**
 * Tier benefits at each backend boundary (#944). Backend rules: Bronze 0–200,
 * Silver 201–400, Gold 401–600, Platinum 601–800, Diamond 801–1000, with
 * inclusive upper bounds.
 */
const BOUNDARIES: Array<{
  score: number
  tier: string
  next: string | null
  benefits: string[]
  pointsToNext: number | null
}> = [
  { score: 200, tier: "Bronze", next: "Silver", pointsToNext: 1,
    benefits: ["Create circles (up to 5 members)", "Contribute up to 100 USDC", "Basic collateral (10%)"] },
  { score: 201, tier: "Silver", next: "Gold", pointsToNext: 200,
    benefits: ["Create circles (up to 10 members)", "Contribute up to 500 USDC", "Reduced collateral (5%)"] },
  { score: 400, tier: "Silver", next: "Gold", pointsToNext: 1,
    benefits: ["Create circles (up to 10 members)", "Contribute up to 500 USDC", "Reduced collateral (5%)"] },
  { score: 401, tier: "Gold", next: "Platinum", pointsToNext: 200,
    benefits: ["Create circles (up to 20 members)", "Contribute up to 2,000 USDC", "Low collateral (3%)", "Access to auction payouts"] },
  { score: 600, tier: "Gold", next: "Platinum", pointsToNext: 1,
    benefits: ["Create circles (up to 20 members)", "Contribute up to 2,000 USDC", "Low collateral (3%)", "Access to auction payouts"] },
  { score: 601, tier: "Platinum", next: "Diamond", pointsToNext: 200,
    benefits: ["Create circles (up to 50 members)", "Contribute up to 10,000 USDC", "Minimal collateral (1%)", "Vote payout priority"] },
  { score: 800, tier: "Platinum", next: "Diamond", pointsToNext: 1,
    benefits: ["Create circles (up to 50 members)", "Contribute up to 10,000 USDC", "Minimal collateral (1%)", "Vote payout priority"] },
  { score: 801, tier: "Diamond", next: null, pointsToNext: null,
    benefits: ["Create circles (up to 100 members)", "Contribute up to 50,000 USDC", "Zero collateral (0%)", "Governance proposal rights", "Early feature access"] },
]

describe("TierCard benefits at tier boundaries", () => {
  it.each(BOUNDARIES)("score $score shows $tier benefits", ({ score, tier, next, benefits, pointsToNext }) => {
    render(<TierCard score={score} streak={0} completions={0} totalContributed={0} defaults={0} />)

    expect(screen.getByRole("heading", { level: 2, name: tier })).toBeDefined()
    expect(screen.getByRole("heading", { level: 3, name: `Your ${tier} Benefits` })).toBeDefined()

    const unlocked = screen.getByRole("heading", { level: 3, name: `Your ${tier} Benefits` }).parentElement!
    for (const benefit of benefits) {
      expect(unlocked.textContent).toContain(benefit)
    }

    if (next) {
      expect(screen.getByRole("heading", { level: 4, name: `Locked — ${next} Benefits` })).toBeDefined()
      expect(screen.getByText(`points needed for ${next}`, { exact: false })).toBeDefined()
      expect(screen.getByText(String(pointsToNext))).toBeDefined()
    } else {
      expect(screen.queryByText(/^Locked —/)).toBeNull()
      expect(screen.getByText("Maximum tier achieved")).toBeDefined()
    }
  })
})
