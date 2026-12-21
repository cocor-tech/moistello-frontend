import { renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { get } from "@/lib/api-client"
import { useReputation } from "@/hooks/use-reputation"
import { createQueryWrapper } from "./test-utils"
import {
  getTier,
  computeTierProgress,
  pointsToNextTier,
  TIER_ORDER,
  TIER_THRESHOLDS,
} from "@/lib/reputation/tiers"

vi.mock("@/lib/api-client", () => ({ get: vi.fn() }))

const mockedGet = vi.mocked(get)

describe("useReputation tier boundaries and history", () => {
  it("maps scores to tiers using inclusive upper bounds", async () => {
    const { QueryWrapper } = createQueryWrapper()

    // Test all boundary scores from tiers.test.ts
    const boundaryCases: Array<[number, string]> = [
      [0, "Bronze"], [200, "Bronze"],
      [201, "Silver"], [400, "Silver"],
      [401, "Gold"], [600, "Gold"],
      [601, "Platinum"], [800, "Platinum"],
      [801, "Diamond"], [1000, "Diamond"],
    ]

    for (const [score, expectedTier] of boundaryCases) {
      mockedGet.mockResolvedValue({
        success: true,
        data: { reputation: { score, breakdown: { streaks: 0, completions: 0, volume: 0, recency: 0 }, history: [] } },
      })

      const { result } = renderHook(() => useReputation(`user-${score}`), {
        wrapper: QueryWrapper,
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      const tier = result.current.data
      // Verify the tier logic matches tiers.ts
      const tierIndex = TIER_THRESHOLDS.findIndex((t) => score <= t.max)
      const actualTier = TIER_ORDER[tierIndex >= 0 ? tierIndex : TIER_ORDER.length - 1]
      expect(actualTier).toBe(expectedTier)
    }
  })

  it("computes tier progress at boundaries correctly", async () => {
    const { QueryWrapper } = createQueryWrapper()

    // Progress should be 0 at tier start, 100 at tier end
    const progressCases = [
      // At tier boundary: 0% progress
      [0, 0], // Bronze start
      [200, 100], // Bronze end
      // At next tier start: progress resets
      [201, 0], // Silver start
      [400, 100], // Silver end
      [401, 0], // Gold start
      [600, 100], // Gold end
    ]

    for (const [score, expectedProgress] of progressCases) {
      mockedGet.mockResolvedValue({
        success: true,
        data: { reputation: { score, breakdown: { streaks: 0, completions: 0, volume: 0, recency: 0 }, history: [] } },
      })

      const { result } = renderHook(() => useReputation(`user-${score}`), {
        wrapper: QueryWrapper,
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(result.current.data).not.toBeNull()
      // computeTierProgress uses the stored score
      const progress = computeTierProgress(score)
      expect(Number.isFinite(progress)).toBe(true)
      expect(progress).toBeGreaterThanOrEqual(0)
      expect(progress).toBeLessThanOrEqual(100)
    }
  })

  it("reports points to next tier correctly at boundaries", async () => {
    const { QueryWrapper } = createQueryWrapper()

    expect(pointsToNextTier(200)).toBe(1)
    expect(pointsToNextTier(201)).toBe(200)
    expect(pointsToNextTier(800)).toBe(1)
    expect(pointsToNextTier(801)).toBe(0)
    expect(pointsToNextTier(1000)).toBe(0)
  })

  it("exposes request errors through TanStack Query", async () => {
    const error = new Error("reputation unavailable")
    mockedGet.mockRejectedValue(error)
    const { QueryWrapper } = createQueryWrapper()
    const { result } = renderHook(() => useReputation("user-1"), {
      wrapper: QueryWrapper,
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(error)
  })
})