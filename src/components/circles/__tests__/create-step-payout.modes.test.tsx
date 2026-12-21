import React from "react"
import { describe, it, expect, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { CreateStepPayout } from "../create-step-payout"
import { CreateStepReview } from "../create-step-review"
import { buildCircleFormData, initialCircleForm, validateCircleStep } from "@/lib/circles/circle-creation"
import type { CircleFormData, PayoutType } from "@/types"

const MODES: PayoutType[] = ["random", "fixed", "auction", "vote"]

function Harness({ initial }: { initial: CircleFormData }) {
  const [formData, setFormData] = React.useState(initial)
  return (
    <div>
      <CreateStepPayout formData={formData} setFormData={setFormData} errors={{}} />
      <CreateStepReview formData={formData} isPending={false} errors={{}} />
      <div data-testid="selected-mode">{formData.payoutType}</div>
    </div>
  )
}

describe("create circle payout modes (#963)", () => {
  it.each(MODES)("selects %s mode, reflects in review, and builds matching payload", (mode) => {
    const onChange = vi.fn()
    const base = { ...initialCircleForm(), name: "Mode Circle", contributionAmount: 100, maxMembers: 5 }
    const { rerender } = render(<CreateStepPayout formData={base} setFormData={onChange} errors={{}} />)

    const label = mode === "random" ? "Random" : mode === "fixed" ? "Fixed Order" : mode === "auction" ? "Auction" : "Vote"
    fireEvent.click(screen.getByRole("button", { name: new RegExp(label, "i") }))
    expect(onChange).toHaveBeenCalled()
    // apply updater
    const updater = onChange.mock.calls[0][0] as (p: CircleFormData) => CircleFormData
    const next = updater(base)
    expect(next.payoutType).toBe(mode)
    // no field leakage across modes
    expect(next.name).toBe(base.name)
    expect(next.contributionAmount).toBe(base.contributionAmount)
    expect(next.currency).toBe(base.currency)
    expect(next.frequency).toBe(base.frequency)
    expect(next.maxMembers).toBe(base.maxMembers)

    // preview reflects selected mode
    rerender(<CreateStepPayout formData={next} setFormData={onChange} errors={{}} />)
    const selected = screen.getByRole("button", { name: new RegExp(label, "i") })
    expect(selected).toHaveAttribute("aria-pressed", "true")
    for (const other of MODES.filter((m) => m !== mode)) {
      const otherLabel = other === "random" ? "Random" : other === "fixed" ? "Fixed Order" : other === "auction" ? "Auction" : "Vote"
      expect(screen.getByRole("button", { name: new RegExp(otherLabel, "i") })).toHaveAttribute("aria-pressed", "false")
    }

    // submission payload matches form
    const payload = buildCircleFormData(next)
    expect(payload.payoutType).toBe(mode)
    expect(payload.name).toBe("Mode Circle")
    expect(payload.contributionAmount).toBe(100)
    expect(payload.maxMembers).toBe(5)
    expect(payload).not.toHaveProperty("random")
    expect(payload).not.toHaveProperty("auction")
    expect(payload).not.toHaveProperty("vote")
    expect(payload).not.toHaveProperty("fixed")

    // validates correctly
    const validation = validateCircleStep(4, next, 0)
    expect(validation.success).toBe(true)
    expect(validation.errors).toEqual({})
  })

  it("switching modes does not leak previous mode-specific state", () => {
    render(<Harness initial={{ ...initialCircleForm(), name: "Leak Test" }} />)
    fireEvent.click(screen.getByRole("button", { name: /Auction/i }))
    expect(screen.getByTestId("selected-mode").textContent).toBe("auction")
    expect(screen.getByText("auction")).toBeInTheDocument() // review row value

    fireEvent.click(screen.getByRole("button", { name: /Vote/i }))
    expect(screen.getByTestId("selected-mode").textContent).toBe("vote")
    expect(screen.getByText("vote")).toBeInTheDocument()
    expect(screen.queryByText("auction")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Fixed Order/i }))
    expect(screen.getByTestId("selected-mode").textContent).toBe("fixed")
    fireEvent.click(screen.getByRole("button", { name: /Random/i }))
    expect(screen.getByTestId("selected-mode").textContent).toBe("random")
  });

  it("required base fields still enforced per mode at submit validation", () => {
    for (const mode of MODES) {
      const bad = { ...initialCircleForm(), name: "ab", payoutType: mode }
      const res = validateCircleStep(1, bad, 0)
      expect(res.success).toBe(false)
      expect(res.errors.name).toBeTruthy()
    }
  });
});
