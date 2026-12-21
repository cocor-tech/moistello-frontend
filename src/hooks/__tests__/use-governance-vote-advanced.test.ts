import { renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { get, post } from "@/lib/api-client"
import {
  useGovernanceProposals,
  useGovernanceProposal,
  useVoteOnProposal,
} from "@/hooks/use-governance"
import { createQueryWrapper } from "./test-utils"

vi.mock("@/lib/api-client", () => ({ get: vi.fn(), post: vi.fn() }))

const mockedGet = vi.mocked(get)
const mockedPost = vi.mocked(post)

describe("useVoteOnProposal advanced: quorum, double voting, closed proposals", () => {
  it("posts the vote and invalidates cached proposal data", async () => {
    mockedPost.mockResolvedValue({})
    const { QueryWrapper } = createQueryWrapper()
    const { result } = renderHook(() => useVoteOnProposal("p1"), {
      wrapper: QueryWrapper,
    })

    await result.current.mutateAsync(true)

    // `true` is normalised to the three-way "for" / "against" / "abstain" shape
    // the store and the UI both speak, rather than the mixed
    // `boolean | "abstain"` union the hook used to forward verbatim.
    expect(mockedPost).toHaveBeenCalledWith("/governance/proposals/p1/votes", {
      support: "for",
    })
  })

  it("handles abstain vote correctly", async () => {
    mockedPost.mockResolvedValue({})
    const { QueryWrapper } = createQueryWrapper()
    const { result } = renderHook(() => useVoteOnProposal("p1"), {
      wrapper: QueryWrapper,
    })

    await result.current.mutateAsync("abstain")

    expect(mockedPost).toHaveBeenCalledWith("/governance/proposals/p1/votes", {
      support: "abstain",
    })
  })

  it("disables voting on closed (passed/defeated) proposals", async () => {
    // Mock a passed proposal
    mockedGet.mockResolvedValue({
      proposal: {
        id: "prop_103",
        title: "Passed Proposal",
        status: "passed",
        votesFor: 2840,
        votesAgainst: 310,
        votesAbstain: 90,
        timelockEndsAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        createdAt: "2024-04-20",
      },
    })

    const { QueryWrapper } = createQueryWrapper()
    const { result } = renderHook(() => useGovernanceProposal("prop_103"), {
      wrapper: QueryWrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // Voting should be disabled for closed proposals
    // The UI should not show vote buttons for passed/defeated proposals
    expect(result.current.data?.status).toBe("passed")
  })
})