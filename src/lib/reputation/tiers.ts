/**
 * MoiScore tier rules — the single source of truth for tier boundaries and
 * the benefits each tier unlocks in the UI.
 *
 * Boundaries mirror the backend rules documented in
 * `content/docs/reputation.md`: each tier's upper bound is inclusive, so a
 * score of exactly 200 is still Bronze and 201 is Silver.
 */

export type TierLevel = "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond"

export const TIER_ORDER: readonly TierLevel[] = ["Bronze", "Silver", "Gold", "Platinum", "Diamond"]

export const TIER_THRESHOLDS: readonly { min: number; max: number }[] = [
  { min: 0, max: 200 },
  { min: 201, max: 400 },
  { min: 401, max: 600 },
  { min: 601, max: 800 },
  { min: 801, max: 1000 },
]

export const TIER_BENEFITS: Record<TierLevel, readonly string[]> = {
  Bronze: [
    "Create circles (up to 5 members)",
    "Contribute up to 100 USDC",
    "Basic collateral (10%)",
  ],
  Silver: [
    "Create circles (up to 10 members)",
    "Contribute up to 500 USDC",
    "Reduced collateral (5%)",
  ],
  Gold: [
    "Create circles (up to 20 members)",
    "Contribute up to 2,000 USDC",
    "Low collateral (3%)",
    "Access to auction payouts",
  ],
  Platinum: [
    "Create circles (up to 50 members)",
    "Contribute up to 10,000 USDC",
    "Minimal collateral (1%)",
    "Vote payout priority",
  ],
  Diamond: [
    "Create circles (up to 100 members)",
    "Contribute up to 50,000 USDC",
    "Zero collateral (0%)",
    "Governance proposal rights",
    "Early feature access",
  ],
}

export function getTierIndex(score: number): number {
  const index = TIER_THRESHOLDS.findIndex((t) => score <= t.max)
  return index === -1 ? TIER_THRESHOLDS.length - 1 : index
}

export function getTier(score: number): TierLevel {
  return TIER_ORDER[getTierIndex(score)]
}

/** Percentage (0–100) of the way through the current tier's range. */
export function computeTierProgress(score: number): number {
  const { min, max } = TIER_THRESHOLDS[getTierIndex(score)]
  return Math.max(0, Math.min(100, ((score - min) / (max - min)) * 100))
}

/** Points still needed to reach the next tier; 0 at the top tier. */
export function pointsToNextTier(score: number): number {
  const next = TIER_THRESHOLDS[getTierIndex(score) + 1]
  return next ? next.min - score : 0
}
