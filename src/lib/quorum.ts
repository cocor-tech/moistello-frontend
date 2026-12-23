import type { GovernanceProposal } from "@/lib/governance-api"

/**
 * Minimum yes+no votes a proposal needs to reach quorum. Matches the
 * "Quorum threshold: 1,000 votes" requirement shown on the proposal page.
 */
export const QUORUM_THRESHOLD = 1000

export interface QuorumStatus {
  /** Votes counted toward quorum — yes+no only, excluding abstentions. */
  quorumVotes: number
  /** Percent of QUORUM_THRESHOLD reached, capped at 100. */
  quorumPercent: number
  quorumReached: boolean
}

function sanitizeVoteCount(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value) || value <= 0) return 0
  return Math.floor(value)
}

/**
 * Quorum is yes+no votes against the threshold — the contract excludes
 * abstentions from quorum entirely, so a proposal where most votes are
 * abstain can legitimately fail to reach quorum even with high turnout
 * (issue #491). Abstentions are still shown, just labeled separately
 * rather than folded into this calculation.
 */
export function calculateQuorum(
  proposal: Pick<GovernanceProposal, "votesFor" | "votesAgainst">,
  threshold: number = QUORUM_THRESHOLD,
): QuorumStatus {
  const quorumVotes = sanitizeVoteCount(proposal.votesFor) + sanitizeVoteCount(proposal.votesAgainst)
  // A non-finite threshold cannot be displayed honestly as 0%/100%; fall
  // back to the documented default instead of reporting a misleading count.
  const effectiveThreshold = Number.isFinite(threshold) ? Math.max(0, Math.floor(threshold)) : QUORUM_THRESHOLD
  const quorumPercent =
    effectiveThreshold > 0 ? Math.min(100, Math.round((quorumVotes / effectiveThreshold) * 100)) : 100
  return {
    quorumVotes,
    quorumPercent,
    quorumReached: quorumVotes >= effectiveThreshold,
  }
}

export interface SignerQuorumInput {
  /** On-chain approval threshold, e.g. 2 in a 2-of-3 treasury. */
  threshold: number
  /** Current signer identifiers. Removed signers must not be listed here. */
  signers: readonly string[]
  /** Signer identifiers that have approved, if known. */
  approvals?: readonly string[]
}

export interface SignerQuorumStatus {
  /** Threshold exactly as configured on-chain; never clamped to signerCount. */
  threshold: number
  /** Distinct, non-empty current signers. */
  signerCount: number
  /** Distinct approvals from current signers only. */
  approvalCount: number
  remainingApprovals: number
  quorumReached: boolean
  /** False when removals left fewer signers than the on-chain threshold. */
  reachable: boolean
  /** Operator-facing label, e.g. "2-of-3" or "1-of-1". */
  label: string
}

/**
 * Describe a (possibly legacy) signer quorum without inventing counts.
 *
 * Legacy configurations are where misleading displays come from: a signer
 * who was removed may still appear in an old approvals list, duplicates may
 * inflate the approval count, and clamping a 3-of-2 remainder down to
 * "2-of-2" would claim a quorum is reachable when the on-chain threshold
 * can no longer be met. This helper therefore deduplicates signers and
 * approvals, drops approvals from anyone who is not a current signer, and
 * reports the threshold verbatim with `reachable: false` in that case.
 */
export function describeSignerQuorum(input: SignerQuorumInput): SignerQuorumStatus {
  if (!Number.isInteger(input.threshold) || input.threshold < 1) {
    throw new RangeError(`Signer quorum threshold must be a positive integer, got ${input.threshold}`)
  }
  const signers = new Set(input.signers.map((s) => s.trim()).filter(Boolean))
  const approvals = new Set(
    (input.approvals ?? []).map((s) => s.trim()).filter((s) => signers.has(s)),
  )
  const signerCount = signers.size
  const approvalCount = approvals.size
  return {
    threshold: input.threshold,
    signerCount,
    approvalCount,
    remainingApprovals: Math.max(0, input.threshold - approvalCount),
    quorumReached: approvalCount >= input.threshold,
    reachable: signerCount >= input.threshold,
    label: `${input.threshold}-of-${signerCount}`,
  }
}
