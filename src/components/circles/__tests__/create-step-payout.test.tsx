import React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"

import { CreateStepPayout } from "../create-step-payout"
import { initialCircleForm } from "@/lib/circles/circle-creation"
import type { CircleFormData } from "@/types"

function Harness({
  initial,
  onChange,
}: {
  initial: CircleFormData
  onChange?: (data: CircleFormData) => void
}) {
  const [formData, setFormData] = React.useState(initial)
  React.useEffect(() => {
    onChange?.(formData)
  }, [formData, onChange])
  return <CreateStepPayout formData={formData} setFormData={setFormData} errors={{}} />
}

const payoutButton = (name: RegExp) => screen.getByRole("button", { name })

describe("CreateStepPayout", () => {
  it("renders the four payout types with the current one pressed", () => {
    render(<Harness initial={initialCircleForm()} />)

    expect(screen.getByText("Payout Configuration")).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Payout Type" })).toBeInTheDocument()
    expect(payoutButton(/Random/)).toHaveAttribute("aria-pressed", "true")
    expect(payoutButton(/Fixed Order/)).toHaveAttribute("aria-pressed", "false")
    expect(payoutButton(/Auction/)).toHaveAttribute("aria-pressed", "false")
    expect(payoutButton(/Vote/)).toHaveAttribute("aria-pressed", "false")
  })

  it("selects a different payout type on click", () => {
    const onChange = vi.fn()
    render(<Harness initial={initialCircleForm()} onChange={onChange} />)

    fireEvent.click(payoutButton(/Auction/))

    expect(payoutButton(/Auction/)).toHaveAttribute("aria-pressed", "true")
    expect(payoutButton(/Random/)).toHaveAttribute("aria-pressed", "false")
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ payoutType: "auction" }))
  })

  it("shows existing collateral and MoiScore values with their hints", () => {
    render(<Harness initial={{ ...initialCircleForm(), collateralPercent: 25, minMoiScore: 600 }} />)

    expect(screen.getByLabelText("Collateral % (optional)")).toHaveValue(25)
    expect(screen.getByLabelText("Min MoiScore (optional)")).toHaveValue(600)
    expect(screen.getByText("Percentage of contribution required as collateral")).toBeInTheDocument()
    expect(screen.getByText("Minimum trust score to join")).toBeInTheDocument()
  })

  it("stores numeric values typed into the optional fields", () => {
    const onChange = vi.fn()
    render(<Harness initial={initialCircleForm()} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText("Collateral % (optional)"), { target: { value: "40" } })
    fireEvent.change(screen.getByLabelText("Min MoiScore (optional)"), { target: { value: "750" } })

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ collateralPercent: 40, minMoiScore: 750 }),
    )
  })

  it("clears the optional fields to undefined when emptied", () => {
    const onChange = vi.fn()
    render(<Harness initial={initialCircleForm()} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText("Collateral % (optional)"), { target: { value: "" } })
    fireEvent.change(screen.getByLabelText("Min MoiScore (optional)"), { target: { value: "" } })

    const last = onChange.mock.lastCall?.[0] as CircleFormData
    expect(last.collateralPercent).toBeUndefined()
    expect(last.minMoiScore).toBeUndefined()
    expect(screen.getByLabelText("Collateral % (optional)")).toHaveValue(null)
  })

  it("renders empty inputs when the optional values are missing", () => {
    render(
      <Harness
        initial={{ ...initialCircleForm(), collateralPercent: undefined, minMoiScore: undefined }}
      />,
    )
    expect(screen.getByLabelText("Collateral % (optional)")).toHaveValue(null)
    expect(screen.getByLabelText("Min MoiScore (optional)")).toHaveValue(null)
  })
})
