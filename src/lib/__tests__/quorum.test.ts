import { describe, it, expect } from "vitest"
import { calculateQuorum, describeSignerQuorum, QUORUM_THRESHOLD } from "@/lib/quorum"

describe("calculateQuorum", () => {
  it("counts only yes+no votes toward quorum", () => {
    const result = calculateQuorum({ votesFor: 400, votesAgainst: 300 })
    expect(result.quorumVotes).toBe(700)
  })

  it("excludes abstentions even when they make up most of the votes (issue #491)", () => {
    // A majority-abstain proposal: 5000 abstain, but only 300 yes+no —
    // quorum must reflect the 300, not the 5300 total turnout.
    const result = calculateQuorum({ votesFor: 200, votesAgainst: 100 })
    expect(result.quorumVotes).toBe(300)
    expect(result.quorumReached).toBe(false)
    expect(result.quorumPercent).toBe(Math.round((300 / QUORUM_THRESHOLD) * 100))
  })

  it("reports quorum reached once yes+no meets the threshold, regardless of abstain volume", () => {
    const result = calculateQuorum({ votesFor: 700, votesAgainst: 300 })
    expect(result.quorumVotes).toBe(QUORUM_THRESHOLD)
    expect(result.quorumReached).toBe(true)
    expect(result.quorumPercent).toBe(100)
  })

  it("caps the percent at 100 when yes+no exceeds the threshold", () => {
    const result = calculateQuorum({ votesFor: 5000, votesAgainst: 5000 })
    expect(result.quorumPercent).toBe(100)
  })

  it("defaults missing vote counts to zero", () => {
    const result = calculateQuorum({} as { votesFor: number; votesAgainst: number })
    expect(result.quorumVotes).toBe(0)
    expect(result.quorumReached).toBe(false)
  })
})

describe("describeSignerQuorum (legacy treasuries, issue #1048)", () => {
  it("reports a 1-of-1 treasury", () => {
    const result = describeSignerQuorum({ threshold: 1, signers: ["alice"], approvals: ["alice"] })
    expect(result).toMatchObject({ label: "1-of-1", signerCount: 1, approvalCount: 1, quorumReached: true, reachable: true, remainingApprovals: 0 })
  })

  it("reports a 2-of-3 treasury before and at quorum", () => {
    const pending = describeSignerQuorum({ threshold: 2, signers: ["alice", "bob", "carol"], approvals: ["alice"] })
    expect(pending).toMatchObject({ label: "2-of-3", approvalCount: 1, quorumReached: false, remainingApprovals: 1 })
    const reached = describeSignerQuorum({ threshold: 2, signers: ["alice", "bob", "carol"], approvals: ["alice", "carol"] })
    expect(reached).toMatchObject({ label: "2-of-3", approvalCount: 2, quorumReached: true, remainingApprovals: 0 })
  })

  it("does not count approvals from a removed signer", () => {
    // Carol was removed after approving; her stale approval must not be
    // displayed as counting toward the on-chain 2-of-2 remainder.
    const result = describeSignerQuorum({ threshold: 2, signers: ["alice", "bob"], approvals: ["alice", "carol"] })
    expect(result).toMatchObject({ label: "2-of-2", signerCount: 2, approvalCount: 1, quorumReached: false })
  })

  it("flags an unreachable quorum instead of clamping the threshold", () => {
    const result = describeSignerQuorum({ threshold: 3, signers: ["alice", "bob"], approvals: ["alice", "bob"] })
    expect(result).toMatchObject({ label: "3-of-2", threshold: 3, reachable: false, quorumReached: false })
  })

  it("deduplicates signers and approvals and ignores blank identifiers", () => {
    const result = describeSignerQuorum({ threshold: 2, signers: ["alice", "alice", " bob ", ""], approvals: ["alice", "alice", "mallory"] })
    expect(result).toMatchObject({ label: "2-of-2", signerCount: 2, approvalCount: 1 })
  })

  it("rejects thresholds that cannot be displayed honestly", () => {
    for (const threshold of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => describeSignerQuorum({ threshold, signers: ["alice"] })).toThrow(RangeError)
    }
  })
})

describe("calculateQuorum boundary cases", () => {
  it("never lets negative, fractional, or non-finite counts mislead the display", () => {
    expect(calculateQuorum({ votesFor: -500, votesAgainst: 300 }).quorumVotes).toBe(300)
    expect(calculateQuorum({ votesFor: Number.NaN, votesAgainst: 10.9 }).quorumVotes).toBe(10)
    expect(calculateQuorum({ votesFor: 1000, votesAgainst: 0 }, Number.NaN).quorumReached).toBe(true)
  })
})
