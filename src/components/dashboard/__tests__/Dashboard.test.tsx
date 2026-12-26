import React from "react"
import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import { Dashboard } from "../Dashboard"

describe("Dashboard Memoization and Stability", () => {
  const sampleCircles = [
    {
      id: "1",
      name: "Circle Alpha",
      balance: 50000,
      membersCount: 5,
      status: "active",
    },
    {
      id: "2",
      name: "Circle Beta",
      balance: 100000,
      membersCount: 10,
      status: "pending",
    },
  ]

  it("renders dashboard stats and circles correctly", () => {
    render(<Dashboard circles={sampleCircles} />)

    expect(screen.getByText("Dashboard")).toBeInTheDocument()
    expect(screen.getByText("Circle Alpha")).toBeInTheDocument()
    expect(screen.getByText("Circle Beta")).toBeInTheDocument()
    expect(screen.getByText("₦150,000")).toBeInTheDocument()
    expect(screen.getByText("2")).toBeInTheDocument() // Total Circles
  })

  it("filters circles correctly when filter status changes", () => {
    render(<Dashboard circles={sampleCircles} />)

    expect(screen.getByText("Circle Alpha")).toBeInTheDocument()
    expect(screen.getByText("Circle Beta")).toBeInTheDocument()

    // Click 'Active' filter button
    const activeButton = screen.getByRole("button", { name: /^active$/i })
    fireEvent.click(activeButton)

    expect(screen.getByText("Circle Alpha")).toBeInTheDocument()
    expect(screen.queryByText("Circle Beta")).not.toBeInTheDocument()
  })

  it("triggers onRefresh callback when refresh button is clicked", () => {
    const handleRefresh = vi.fn()
    render(<Dashboard circles={sampleCircles} onRefresh={handleRefresh} />)

    const refreshButton = screen.getByRole("button", { name: /refresh/i })
    fireEvent.click(refreshButton)

    expect(handleRefresh).toHaveBeenCalledTimes(1)
  })
})
