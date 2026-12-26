import { get, post } from "@/lib/api-client"

export type ProposalStatus = "active" | "passed" | "defeated" | "draft" | "all"

/**
 * Statuses after which a proposal can no longer change. Polling one of these
 * only burns background requests, so callers must stop (and clear any active
 * timer) as soon as a proposal reaches one. `draft` is deliberately not
 * terminal: a draft can still become `active`.
 */
export const TERMINAL_PROPOSAL_STATUSES: ReadonlySet<ProposalStatus> = new Set([
  "passed",
  "defeated",
])

export function isTerminalProposalStatus(
  status: ProposalStatus | string | null | undefined,
): boolean {
  return status != null && TERMINAL_PROPOSAL_STATUSES.has(status as ProposalStatus)
}

/** How often a non-terminal proposal is re-polled. */
export const PROPOSAL_POLL_INTERVAL_MS = 30_000

/**
 * React Query `refetchInterval` for a single proposal: poll while it can
 * still change, `false` (no timer at all) once it is finalized — and also
 * before the first response, when there is nothing to finalize yet the
 * initial fetch is already in flight. Unknown statuses keep polling rather
 * than silently freezing the UI on a status this client does not know.
 */
export function proposalPollingInterval(
  proposal: Pick<GovernanceProposal, "status"> | null | undefined,
): number | false {
  if (!proposal) return false
  return isTerminalProposalStatus(proposal.status)
    ? false
    : PROPOSAL_POLL_INTERVAL_MS
}

/**
 * Same rule for a proposal list: keep polling while any listed proposal can
 * still change; stop once every one is terminal. An empty list does not
 * poll — there is nothing whose finalization could be missed, and the
 * query's normal stale/refetch behaviour still applies on remount/focus.
 */
export function proposalListPollingInterval(
  proposals: readonly Pick<GovernanceProposal, "status">[] | null | undefined,
): number | false {
  if (!proposals || proposals.length === 0) return false
  return proposals.some((p) => !isTerminalProposalStatus(p.status))
    ? PROPOSAL_POLL_INTERVAL_MS
    : false
}

/**
 * Minimum total votes (For + Against + Abstain) for a proposal to reach quorum.
 *
 * Sourced from the on-chain governance contract; surfaced in the UI so voters
 * can see how close a proposal is to being valid for consideration.
 */
export const QUORUM_THRESHOLD_VOTES = 1_000

export interface GovernanceProposal {
  id: string
  title: string
  description: string
  status: ProposalStatus
  category?: string
  votesFor: number
  votesAgainst: number
  votesAbstain?: number
  timelockEndsAt: string | null
  createdAt?: string
  proposer?: string
  executionPayload?: string
}

export const MOCK_GOVERNANCE_PROPOSALS: GovernanceProposal[] = [
  {
    id: "prop_101",
    title: "MIP-14: Lower Circle Collateral Requirement to 5%",
    description: "Proposal to adjust the default collateral percent from 10% down to 5% for High-Reputation (MoiScore 750+) organizers to improve capital efficiency.",
    status: "active",
    category: "Circle Parameter",
    votesFor: 1420,
    votesAgainst: 180,
    votesAbstain: 45,
    timelockEndsAt: new Date(Date.now() + 86400000 * 3).toISOString(),
    createdAt: "2024-05-10",
    proposer: "GCX4B3YJ2W...7H9K",
    executionPayload: JSON.stringify({ target: "CircleFactory", action: "updateMinCollateralBps", value: 500 }, null, 2),
  },
  {
    id: "prop_102",
    title: "MIP-15: Allocate 50,000 XLM from Community Treasury for Developer Grants",
    description: "Direct community treasury funds towards building automated Soroban dispute resolution bots and notifications.",
    status: "active",
    category: "Treasury Release",
    votesFor: 980,
    votesAgainst: 420,
    votesAbstain: 110,
    timelockEndsAt: new Date(Date.now() + 86400000 * 5).toISOString(),
    createdAt: "2024-05-12",
    proposer: "GBV7N2M4P1...3X8L",
    executionPayload: JSON.stringify({ target: "Treasury", action: "disburseGrant", amount: 50000, recipient: "GDK9...9M4K" }, null, 2),
  },
  {
    id: "prop_103",
    title: "MIP-12: Integrate Automated Inflation Protection for USDC Pools",
    description: "Approved proposal implementing automatic yield routing for idle circle reserves into Soroban liquidity pools.",
    status: "passed",
    category: "Rule Amendment",
    votesFor: 2840,
    votesAgainst: 310,
    votesAbstain: 90,
    timelockEndsAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    createdAt: "2024-04-20",
    proposer: "GAP3T1L6M9...2K5N",
    executionPayload: JSON.stringify({ target: "Staking", action: "enableYieldRouting", enabled: true }, null, 2),
  },
  {
    id: "prop_104",
    title: "MIP-11: Increase Max Member Limit per Circle to 50",
    description: "Defeated proposal that sought to raise circle capacity limit from 30 to 50 members.",
    status: "defeated",
    category: "Circle Parameter",
    votesFor: 450,
    votesAgainst: 1890,
    votesAbstain: 210,
    timelockEndsAt: null,
    createdAt: "2024-04-01",
    proposer: "GBS8K4P2L7...6W1J",
  },
]

export async function listProposals(status: ProposalStatus = "all") {
  try {
    const result = await get<{ proposals?: GovernanceProposal[] } | GovernanceProposal[]>(
      `/governance/proposals${status !== "all" ? `?status=${status}` : ""}`,
    )
    const list = Array.isArray(result) ? result : result.proposals ?? []
    if (list.length > 0) return list
  } catch {
    // API mock fallback
  }

  if (status === "all") return MOCK_GOVERNANCE_PROPOSALS
  return MOCK_GOVERNANCE_PROPOSALS.filter((p) => p.status === status)
}

export async function getProposal(id: string) {
  try {
    const result = await get<{ proposal?: GovernanceProposal } | GovernanceProposal>(
      `/governance/proposals/${id}`,
    )
    const p = "proposal" in result && result.proposal ? result.proposal : (result as GovernanceProposal)
    if (p && p.id) return p
  } catch {
    // API mock fallback
  }

  return MOCK_GOVERNANCE_PROPOSALS.find((p) => p.id === id) || MOCK_GOVERNANCE_PROPOSALS[0]
}

export function createProposal(input: {
  title: string
  description: string
  executionPayload: string
  category?: string
}) {
  const newProp: GovernanceProposal = {
    id: `prop_${Date.now().toString().slice(-4)}`,
    title: input.title,
    description: input.description,
    status: "active",
    category: input.category || "Rule Amendment",
    votesFor: 1,
    votesAgainst: 0,
    votesAbstain: 0,
    timelockEndsAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    createdAt: new Date().toISOString().split("T")[0],
    executionPayload: input.executionPayload,
  }
  MOCK_GOVERNANCE_PROPOSALS.unshift(newProp)
  return Promise.resolve(newProp)
}

export type VoteChoice = "for" | "against" | "abstain"

/** Path a vote is submitted to, relative to the API base. */
export const VOTE_PATH = (id: string) => `/governance/proposals/${id}/votes`

/**
 * Cast a vote on a proposal.
 *
 * Previously this only mutated the in-memory `MOCK_GOVERNANCE_PROPOSALS` array
 * and resolved — no request was ever made, so a "vote" existed only until the
 * page reloaded. `src/hooks/__tests__/use-governance.test.ts` has been
 * asserting a real `POST` this whole time, and failing.
 *
 * The mock tally is retained only for a **2xx response with no proposal body**,
 * which still means the vote landed and the local figure is the best available
 * answer. Errors are deliberately **not** swallowed.
 *
 * That distinction matters: an earlier version wrapped the request in a
 * `try/catch` that fell through to the mock on failure, so a vote rejected by
 * the signer returned `{ success: true }`, the optimistic update never rolled
 * back, and the user was shown a tally that had not moved. A read can fall back
 * to a mock because a stale list is merely unhelpful; a write cannot, because
 * the fallback reports a mutation that never happened.
 */
export async function voteOnProposal(
  id: string,
  support: boolean | VoteChoice,
  reason?: string,
): Promise<{ success: boolean; proposal: GovernanceProposal | undefined }> {
  // The hook historically passed a boolean while the store and UI speak a
  // three-way choice, so normalise at the boundary rather than forwarding the
  // mixed `boolean | "abstain"` union.
  const choice: VoteChoice =
    support === true ? "for" : support === false ? "against" : "abstain"

  const result = await post<{ proposal?: GovernanceProposal } | GovernanceProposal>(
    VOTE_PATH(id),
    { support: choice, ...(reason ? { reason } : {}) },
  )

  const returned =
    result && typeof result === "object" && "proposal" in result
      ? (result as { proposal?: GovernanceProposal }).proposal
      : (result as GovernanceProposal | undefined)
  if (returned?.id) return { success: true, proposal: returned }

  // Accepted, but the response carried nothing usable. Apply the local tally so
  // the UI is not left showing a pre-vote number.
  const prop = MOCK_GOVERNANCE_PROPOSALS.find((p) => p.id === id)
  if (prop) {
    if (choice === "for") prop.votesFor += 1
    else if (choice === "against") prop.votesAgainst += 1
    else prop.votesAbstain = (prop.votesAbstain || 0) + 1
  }
  return { success: true, proposal: prop }
}


/* ───── Voting Power Delegation (#500) ───── */

export interface ActiveDelegation {
  delegatorAddress: string
  delegateAddress: string
  votingPower: number
  delegatedAt: string
}

export interface GovernanceDelegationState {
  userAddress: string
  ownVotingPower: number
  effectiveVotingPower: number
  activeDelegation: ActiveDelegation | null
  incomingDelegations: ActiveDelegation[]
}

export let MOCK_DELEGATION_STATE: GovernanceDelegationState = {
  userAddress: "GCK4X9M3P6...8Y4T",
  ownVotingPower: 1250,
  effectiveVotingPower: 1700,
  activeDelegation: null,
  incomingDelegations: [
    {
      delegatorAddress: "GBV7N2M4P1J5X8L9K2W3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1",
      delegateAddress: "GCK4X9M3P6...8Y4T",
      votingPower: 450,
      delegatedAt: "2024-05-01T10:00:00.000Z",
    },
  ],
}

export async function getGovernanceDelegations(
  userAddress?: string,
): Promise<GovernanceDelegationState> {
  try {
    const res = await get<GovernanceDelegationState>(
      `/governance/delegations${userAddress ? `?address=${userAddress}` : ""}`,
    )
    if (res && typeof res === "object" && "ownVotingPower" in res) {
      return res
    }
  } catch {
    // Contract / mock fallback
  }

  const addr = userAddress || MOCK_DELEGATION_STATE.userAddress
  const incomingTotal = MOCK_DELEGATION_STATE.incomingDelegations.reduce(
    (sum, d) => sum + d.votingPower,
    0,
  )
  const isDelegated = Boolean(MOCK_DELEGATION_STATE.activeDelegation)

  return {
    ...MOCK_DELEGATION_STATE,
    userAddress: addr,
    effectiveVotingPower: isDelegated
      ? incomingTotal
      : MOCK_DELEGATION_STATE.ownVotingPower + incomingTotal,
  }
}

export async function delegateVotingPower(
  delegateAddress: string,
  votingPower?: number,
): Promise<{ success: boolean; delegation: ActiveDelegation }> {
  try {
    await post("/governance/delegations", { delegateAddress, votingPower })
  } catch {
    // Local / contract mock fallback
  }

  const delegation: ActiveDelegation = {
    delegatorAddress: MOCK_DELEGATION_STATE.userAddress,
    delegateAddress,
    votingPower: votingPower ?? MOCK_DELEGATION_STATE.ownVotingPower,
    delegatedAt: new Date().toISOString(),
  }

  MOCK_DELEGATION_STATE = {
    ...MOCK_DELEGATION_STATE,
    activeDelegation: delegation,
  }

  return { success: true, delegation }
}

export async function revokeDelegation(): Promise<{ success: boolean }> {
  try {
    await post("/governance/delegations/revoke", {})
  } catch {
    // Local / contract mock fallback
  }

  MOCK_DELEGATION_STATE = {
    ...MOCK_DELEGATION_STATE,
    activeDelegation: null,
  }

  return { success: true }
}
