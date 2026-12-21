import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { CircleMembersList } from "../circle-members-list"
import type { CircleMember } from "@/types"

function makeMembers(count: number): CircleMember[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `m-${i}`,
    circleId: "c-1",
    userId: `u-${i}`,
    position: i + 1,
    status: "active",
    userName: `Member ${i}`,
    userAddress: null,
    joinedAt: "2026-01-01T00:00:00.000Z",
  }))
}

const renderedNames = () => screen.queryAllByText(/^Member \d+$/)

describe("CircleMembersList windowing", () => {
  it("renders every row for short lists", () => {
    render(<CircleMembersList members={makeMembers(20)} />)
    expect(renderedNames()).toHaveLength(20)
    expect(screen.queryByTestId("circle-members-window")).toBeNull()
  })

  it("only mounts a small window of rows for a 5,000-member list", () => {
    render(<CircleMembersList members={makeMembers(5000)} />)

    const count = renderedNames().length
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(30)
    expect(screen.getByText("Member 0")).toBeInTheDocument()
    expect(screen.queryByText("Member 4999")).toBeNull()
  })

  it("swaps the mounted rows on scroll and keeps the render count bounded", () => {
    render(<CircleMembersList members={makeMembers(5000)} />)
    const viewport = screen.getByTestId("circle-members-window")

    viewport.scrollTop = 80 * 2500
    fireEvent.scroll(viewport)

    expect(screen.queryByText("Member 0")).toBeNull()
    expect(screen.getByText("Member 2500")).toBeInTheDocument()
    expect(renderedNames().length).toBeLessThan(30)
  })
})
