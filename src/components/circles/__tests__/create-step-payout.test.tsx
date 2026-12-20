import React from "react"
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, it, expect } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"

import { CreateStepPayout } from "../create-step-payout"
import { initialCircleForm } from "@/lib/circles/circle-creation"
import type { CircleFormData } from "@/types"

const MODES = [
  { label: "Random", description: "Recipient randomly selected each round", value: "random" },
  { label: "Fixed Order", description: "Predetermined payout order", value: "fixed" },
  { label: "Auction", description: "Bid discount for early payout", value: "auction" },
  { label: "Vote", description: "Members vote on recipient", value: "vote" },
] as const

function Harness({ onChange }: { onChange?: (d: CircleFormData) => void }) {
  const [formData, setFormData] = React.useState(initialCircleForm())
  React.useEffect(() => onChange?.(formData), [formData, onChange])
  return <CreateStepPayout formData={formData} setFormData={setFormData} errors={{}} />
}

describe("CreateStepPayout", () => {
  it("offers the four payout modes with Random selected by default", () => {
    render(<Harness />)
    for (const mode of MODES) {
      expect(screen.getByText(mode.label)).toBeInTheDocument()
      expect(screen.getByText(mode.description)).toBeInTheDocument()
    }
    expect(screen.getByRole("button", { name: /Random/ })).toHaveAttribute("aria-pressed", "true")
  })

  it.each(MODES)("selecting $label sets payoutType to $value", ({ label, value }) => {
    let latest: CircleFormData | undefined
    render(<Harness onChange={(d) => { latest = d }} />)
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${label}`) }))
    expect(latest?.payoutType).toBe(value)
    expect(screen.getByRole("button", { name: new RegExp(`^${label}`) })).toHaveAttribute("aria-pressed", "true")
  })

  it("is documented in content/docs/payout-modes.md with the same wizard labels", () => {
    const doc = readFileSync(path.join(process.cwd(), "content/docs/payout-modes.md"), "utf8")
    for (const mode of MODES) {
      expect(doc).toContain(`"${mode.label}: ${mode.description}"`)
    }
  })
})
