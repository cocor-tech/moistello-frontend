import React from "react"
import { describe, it, expect, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { CreateStepPayout } from "../create-step-payout"
import { initialCircleForm } from "@/lib/circles/circle-creation"
import type { CircleFormData } from "@/types"

function Harness({ initial = initialCircleForm() }: { initial?: CircleFormData }) {
  const [formData, setFormData] = React.useState(initial)
  return <CreateStepPayout formData={formData} setFormData={setFormData} errors={{}} />
}

describe("CreateStepPayout", () => {
  it("renders all payout modes and selects random by default", () => {
    render(<Harness />)
    expect(screen.getByRole("button", { name: /Random/i })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: /Fixed Order/i })).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByRole("button", { name: /Auction/i })).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByRole("button", { name: /Vote/i })).toHaveAttribute("aria-pressed", "false")
  })

  it("updates payout type when a mode is selected", () => {
    const setFormData = vi.fn()
    render(<CreateStepPayout formData={initialCircleForm()} setFormData={setFormData} errors={{}} />)
    fireEvent.click(screen.getByRole("button", { name: /Auction/i }))
    const updater = setFormData.mock.calls[0][0] as (p: CircleFormData) => CircleFormData
    expect(updater(initialCircleForm()).payoutType).toBe("auction")
  })

  it("updates optional numeric fields", () => {
    render(<Harness />)
    const collateral = screen.getByLabelText("Collateral % (optional)")
    fireEvent.change(collateral, { target: { value: "15" } })
    expect(collateral).toHaveValue(15)
    const minScore = screen.getByLabelText("Min MoiScore (optional)")
    fireEvent.change(minScore, { target: { value: "120" } })
    expect(minScore).toHaveValue(120)
  })
})
