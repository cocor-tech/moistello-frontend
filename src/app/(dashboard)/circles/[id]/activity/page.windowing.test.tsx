import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import ActivityPage from "./page"

const mockMembers = vi.fn()
const mockRounds = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "circle-1" }),
  usePathname: () => "/circles/circle-1/activity",
}))

vi.mock("@/hooks/use-circles", () => ({
  useCircle: () => ({ data: { id: "circle-1", name: "Test circle", createdAt: "2026-01-01T00:00:00.000Z" } }),
  useCircleMembers: () => ({ data: mockMembers() }),
  useCircleRounds: () => ({ data: mockRounds() }),
}))

vi.mock("@/components/shared/page-header", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}))

function makeMembers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `m-${i}`,
    userId: `u-${i}`,
    userName: `Member${String(i).padStart(5, "0")}`,
    // Newest first once sorted: the higher the index, the later the join date.
    joinedAt: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString(),
  }))
}

const rows = () => screen.queryAllByTestId("activity-row")

describe("Circle activity page windowing", () => {
  beforeEach(() => {
    mockRounds.mockReturnValue([])
  })

  it("renders every event for a short feed", () => {
    mockMembers.mockReturnValue(makeMembers(12))
    render(<ActivityPage />)
    expect(rows()).toHaveLength(12)
  })

  it("keeps the DOM row count bounded for thousands of events", () => {
    mockMembers.mockReturnValue(makeMembers(3000))
    render(<ActivityPage />)
    expect(rows().length).toBeGreaterThan(0)
    expect(rows().length).toBeLessThan(40)
    // Newest event is first.
    expect(screen.getByText("Member02999 joined the circle")).toBeTruthy()

    const viewport = screen.getByTestId("activity-window")
    viewport.scrollTop = 1500 * 84
    fireEvent.scroll(viewport)

    expect(rows().length).toBeLessThan(40)
    expect(screen.getByText("Member01499 joined the circle")).toBeTruthy()
    expect(screen.queryByText("Member02999 joined the circle")).toBeNull()
  })
})
