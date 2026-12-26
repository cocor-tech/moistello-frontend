import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { CommunityActivityList, COMMUNITY_ACTIVITY_ROW_HEIGHT, type CommunityActivityItem } from "./community-activity-list"

function makeEvents(count: number): CommunityActivityItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `event-${i}`,
    createdAt: "2026-01-01T00:00:00.000Z",
    metadata: { actorName: `Actor${i}x` },
  }))
}

const getLabel = () => "joined the community"
const rows = () => screen.queryAllByTestId("community-activity-row")

describe("CommunityActivityList windowing", () => {
  it("renders every row for a short feed", () => {
    render(<CommunityActivityList events={makeEvents(10)} getLabel={getLabel} />)
    expect(rows()).toHaveLength(10)
  })

  it("keeps the DOM row count bounded for thousands of events", () => {
    render(<CommunityActivityList events={makeEvents(3000)} getLabel={getLabel} />)
    expect(rows().length).toBeGreaterThan(0)
    expect(rows().length).toBeLessThan(40)

    const viewport = screen.getByTestId("community-activity-window")
    viewport.scrollTop = 1500 * COMMUNITY_ACTIVITY_ROW_HEIGHT
    fireEvent.scroll(viewport)

    expect(rows().length).toBeLessThan(40)
    expect(screen.getByText("Actor1500x")).toBeTruthy()
    expect(screen.queryByText("Actor0x")).toBeNull()
  })
})
