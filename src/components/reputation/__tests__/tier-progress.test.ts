import { describe, it, expect } from "vitest"
import {
  TIER_ORDER,
  computeTierProgress as computeProgress,
  getTierIndex,
  pointsToNextTier,
} from "@/lib/reputation/tiers"

describe("tier progress calculation", () => {
  it("calculates 0 % progress at the start of the Bronze tier (score=0)", () => {
    expect(computeProgress(0)).toBe(0)
  })

  it("calculates 100 % progress at the top of the Bronze tier (score=200)", () => {
    expect(computeProgress(200)).toBe(100)
  })

  it("calculates progress within a tier correctly", () => {
    // Silver tier: 201–400, so score 300 is (300 - 201) / (400 - 201) ≈ 49.75 %
    expect(computeProgress(300)).toBeCloseTo(49.75, 1)
  })

  it("never returns a value outside 0–100", () => {
    for (const score of [0, 1, 100, 200, 201, 400, 401, 600, 601, 800, 801, 1000]) {
      const p = computeProgress(score)
      expect(Number.isFinite(p)).toBe(true)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThanOrEqual(100)
    }
  })

  it("maps scores to tiers using inclusive upper bounds", () => {
    const cases: Array<[number, string]> = [
      [0, "Bronze"], [200, "Bronze"],
      [201, "Silver"], [400, "Silver"],
      [401, "Gold"], [600, "Gold"],
      [601, "Platinum"], [800, "Platinum"],
      [801, "Diamond"], [1000, "Diamond"],
    ]
    for (const [score, tier] of cases) {
      expect(TIER_ORDER[getTierIndex(score)]).toBe(tier)
    }
  })

  it("reports points to the next tier, and 0 at the top tier", () => {
    expect(pointsToNextTier(200)).toBe(1)
    expect(pointsToNextTier(201)).toBe(200)
    expect(pointsToNextTier(800)).toBe(1)
    expect(pointsToNextTier(801)).toBe(0)
    expect(pointsToNextTier(1000)).toBe(0)
  })
})
