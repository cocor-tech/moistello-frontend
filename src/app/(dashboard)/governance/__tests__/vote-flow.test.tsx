/**
 * Vote flow and quorum display for the proposal detail page.
 *
 * Drives the page through the real hooks, store and modal with only the HTTP
 * client mocked, so what is asserted is what a voter sees after each step.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

import ProposalDetailPage from "../[id]/page"
import { get, post } from "@/lib/api-client"
import { useGovernanceVotes } from "@/stores/governance-votes-store"

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "flow1" }) }))
vi.mock("@/lib/api-client", () => ({ get: vi.fn(), post: vi.fn() }))

const mockedGet = vi.mocked(get)
const mockedPost = vi.mocked(post)

type Proposal = {
  id: string
  title: string
  description: string
  status: "active" | "passed" | "defeated"
  votesFor: number
  votesAgainst: number
  votesAbstain: number
  timelockEndsAt: string | null
}

function proposal(overrides: Partial<Proposal> = {}): Proposal {
  return {
    id: "flow1",
    title: "Flow proposal",
    description: "Vote flow test",
    status: "active",
    votesFor: 400,
    votesAgainst: 100,
    votesAbstain: 50,
    timelockEndsAt: null,
    ...overrides,
  }
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ProposalDetailPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  useGovernanceVotes.getState().clearAll()
})

describe("vote flow", () => {
  it("shows vote buttons and the current tally on an active proposal", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal() })
    renderPage()

    expect(await screen.findByTestId("vote-for-button")).toBeInTheDocument()
    expect(screen.getByTestId("vote-against-button")).toBeInTheDocument()
    expect(screen.getByTestId("vote-abstain-button")).toBeInTheDocument()
    expect(screen.getByText("For: 400 (73%)")).toBeInTheDocument()
    expect(screen.getByText("Against: 100 (18%)")).toBeInTheDocument()
    expect(screen.getByText("Total: 550 votes")).toBeInTheDocument()
  })

  it("opens a confirmation modal naming the chosen side and submits nothing until confirmed", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal() })
    renderPage()

    fireEvent.click(await screen.findByTestId("vote-against-button"))

    expect(await screen.findByText("VOTE AGAINST")).toBeInTheDocument()
    expect(mockedPost).not.toHaveBeenCalled()
  })

  it("submits the vote, updates the tally and shows the recorded choice", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal() })
    // The server tally after the vote: refetches must see it, not the stale one.
    mockedPost.mockImplementation(async () => {
      mockedGet.mockResolvedValue({ proposal: proposal({ votesFor: 401 }) })
      return { proposal: proposal({ votesFor: 401 }) }
    })
    renderPage()

    fireEvent.click(await screen.findByTestId("vote-for-button"))
    fireEvent.click(await screen.findByTestId("submit-confirm-vote"))

    await waitFor(() => expect(mockedPost).toHaveBeenCalledTimes(1))
    expect(mockedPost.mock.calls[0][1]).toMatchObject({ support: "for" })

    expect(await screen.findByText("FOR", { selector: "strong" })).toBeInTheDocument()
    expect(screen.queryByTestId("vote-for-button")).not.toBeInTheDocument()
    expect(screen.getByText("For: 401 (73%)")).toBeInTheDocument()
    expect(useGovernanceVotes.getState().votes["flow1"]?.choice).toBe("for")
  })

  it("keeps the vote buttons and records nothing when the submission fails", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal() })
    mockedPost.mockRejectedValue(new Error("rejected"))
    renderPage()

    fireEvent.click(await screen.findByTestId("vote-abstain-button"))
    fireEvent.click(await screen.findByTestId("submit-confirm-vote"))

    await waitFor(() => expect(mockedPost).toHaveBeenCalled())
    await waitFor(() => expect(screen.getByText("Total: 550 votes")).toBeInTheDocument())
    expect(useGovernanceVotes.getState().votes["flow1"]).toBeUndefined()
    expect(screen.getByTestId("vote-for-button")).toBeInTheDocument()
    expect(screen.getByText("Abstain: 50 (9%)")).toBeInTheDocument()
  })

  it("hides voting once the proposal is no longer active", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal({ status: "passed" }) })
    renderPage()

    expect(await screen.findByText(/voting is closed for this proposal/i)).toBeInTheDocument()
    expect(screen.queryByTestId("vote-for-button")).not.toBeInTheDocument()
  })
})

describe("quorum display", () => {
  it("shows progress and votes still needed while quorum is unmet, counting For + Against only", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal({ votesFor: 300, votesAgainst: 100, votesAbstain: 500 }) })
    renderPage()

    const bar = await screen.findByRole("progressbar", { name: /quorum progress/i })
    // 400 qualifying votes of 1000; the 500 abstentions do not count.
    expect(bar.getAttribute("aria-valuenow")).toBe("40")
    expect(screen.getByText(/600 more votes needed to reach quorum/i)).toBeInTheDocument()
    expect(screen.getByText(/Quorum: 400 \/ 1,000 votes/)).toBeInTheDocument()
    expect(screen.queryByText(/\(reached\)/)).not.toBeInTheDocument()
  })

  it("flags quorum as reached once For + Against hits the threshold", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal({ votesFor: 700, votesAgainst: 300, votesAbstain: 0 }) })
    renderPage()

    const bar = await screen.findByRole("progressbar", { name: /quorum progress/i })
    expect(bar.getAttribute("aria-valuenow")).toBe("100")
    expect(screen.getByTestId("quorum-status")).toHaveTextContent("Reached")
    expect(screen.getByText(/quorum reached\. the outcome of this vote is binding/i)).toBeInTheDocument()
    expect(within(screen.getByTestId("quorum-progress")).queryByText(/more votes? needed/i)).not.toBeInTheDocument()
  })

  it("advances the quorum figures after a vote lands", async () => {
    mockedGet.mockResolvedValue({ proposal: proposal({ votesFor: 500, votesAgainst: 499, votesAbstain: 0 }) })
    mockedPost.mockResolvedValue({ proposal: proposal({ votesFor: 501, votesAgainst: 499, votesAbstain: 0 }) })
    renderPage()

    expect(await screen.findByText(/1 more vote needed to reach quorum/i)).toBeInTheDocument()

    fireEvent.click(screen.getByTestId("vote-for-button"))
    fireEvent.click(await screen.findByTestId("submit-confirm-vote"))

    await waitFor(() =>
      expect(screen.getByText(/quorum reached\. the outcome of this vote is binding/i)).toBeInTheDocument(),
    )
  })
})
