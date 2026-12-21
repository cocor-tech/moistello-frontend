import { render, screen } from "@testing-library/react"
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

describe("CircleMembersList pagination and search", () => {
  it("renders all rows for short lists under windowing threshold", () => {
    render(<CircleMembersList members={makeMembers(20)} />)
    expect(renderedNames()).toHaveLength(20)
    expect(screen.queryByTestId("circle-members-window")).toBeNull()
  })

  it("only mounts a small window of rows for a 100+ member list", () => {
    render(<CircleMembersList members={makeMembers(120)} />)

    const count = renderedNames().length
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(30)
    // First row should be visible
    expect(screen.getByText("Member 1")).toBeInTheDocument()
    // Last member should NOT be visible (windowed)
    expect(screen.queryByText("Member 120")).toBeNull()
  })

  it("swaps the mounted rows on scroll and keeps the render count bounded", () => {
    render(<CircleMembersList members={makeMembers(5000)} />)
    const viewport = screen.getByTestId("circle-members-window")

    viewport.scrollTop = 80 * 2500
    const { fireEvent } = require("@testing-library/react")
    fireEvent.scroll(viewport)

    expect(screen.queryByText("Member 0")).toBeNull()
    expect(screen.getByText("Member 2500")).toBeInTheDocument()
    expect(renderedNames().length).toBeLessThan(30)
  })

  it("renders empty state when no members", () => {
    render(<CircleMembersList members={[]} />)
    expect(screen.getByText("No members found.")).toBeInTheDocument()
  })
})