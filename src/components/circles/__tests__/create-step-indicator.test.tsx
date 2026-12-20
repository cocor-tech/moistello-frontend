import React from "react"
import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"

import { CreateStepIndicator, type Step } from "../create-step-indicator"

const STEPS: Step[] = [
  { label: "Basics" },
  { label: "Financials" },
  { label: "Payout" },
  { label: "Review" },
]

function circleFor(label: string) {
  // The circle is the sibling rendered just before the label span.
  const labelEl = screen.getByText(label)
  return labelEl.previousElementSibling as HTMLElement
}

describe("CreateStepIndicator", () => {
  it("renders every step label with its number when nothing is completed", () => {
    render(<CreateStepIndicator currentStep={1} steps={STEPS} />)

    STEPS.forEach((step, i) => {
      expect(screen.getByText(step.label)).toBeInTheDocument()
      expect(circleFor(step.label)).toHaveTextContent(String(i + 1))
    })
  })

  it("replaces completed step numbers with a check icon and highlights the current step", () => {
    const { container } = render(<CreateStepIndicator currentStep={3} steps={STEPS} />)

    // Steps 1 and 2 are completed: no number, an svg check instead.
    expect(circleFor("Basics")).not.toHaveTextContent("1")
    expect(circleFor("Basics").querySelector("svg")).not.toBeNull()
    expect(circleFor("Financials").querySelector("svg")).not.toBeNull()

    // Step 3 is current, step 4 is upcoming.
    expect(circleFor("Payout")).toHaveTextContent("3")
    expect(circleFor("Payout")).toHaveClass("gradient-bg")
    expect(screen.getByText("Payout")).toHaveClass("gradient-text")
    expect(circleFor("Review")).toHaveTextContent("4")
    expect(screen.getByText("Review")).toHaveClass("text-muted-foreground")

    // One connector between each pair of steps; completed ones use the gradient.
    const connectors = container.querySelectorAll(".flex-1.mx-3")
    expect(connectors).toHaveLength(STEPS.length - 1)
    expect(connectors[0]).toHaveClass("bg-gradient-to-r")
    expect(connectors[2]).not.toHaveClass("bg-gradient-to-r")
  })

  it("uses explicit step numbers instead of the index when provided", () => {
    render(
      <CreateStepIndicator
        currentStep={5}
        steps={[
          { key: "a", label: "Alpha", number: 4 },
          { key: "b", label: "Beta", number: 5 },
          { key: "c", label: "Gamma", number: 6 },
        ]}
      />,
    )

    expect(circleFor("Alpha").querySelector("svg")).not.toBeNull()
    expect(circleFor("Beta")).toHaveTextContent("5")
    expect(circleFor("Gamma")).toHaveTextContent("6")
  })

  it("shows the optional marker only for the auth variant", () => {
    const steps: Step[] = [{ label: "Account" }, { label: "Passkey", optional: true }]

    const { rerender } = render(<CreateStepIndicator currentStep={1} steps={steps} variant="auth" />)
    expect(screen.getByText("(optional)")).toBeInTheDocument()
    expect(circleFor("Account")).toHaveClass("h-8", "w-8", "gradient-bg")

    rerender(<CreateStepIndicator currentStep={1} steps={steps} variant="compact" />)
    expect(screen.queryByText("(optional)")).not.toBeInTheDocument()
    expect(circleFor("Account")).toHaveClass("ring-4")
    expect(screen.getByText("Passkey")).toHaveClass("text-gray-500")
  })

  it("merges a custom className onto the wrapper", () => {
    const { container } = render(
      <CreateStepIndicator currentStep={1} steps={STEPS} className="custom-wrapper" />,
    )
    expect(container.firstElementChild).toHaveClass("custom-wrapper", "mb-10")
  })

  it("renders an empty track without crashing when there are no steps", () => {
    const { container } = render(<CreateStepIndicator currentStep={1} steps={[]} />)
    expect(container.querySelector(".max-w-md")?.childElementCount).toBe(0)
  })

  it("marks every step completed when currentStep is past the last step", () => {
    render(<CreateStepIndicator currentStep={99} steps={STEPS} />)
    STEPS.forEach((step) => {
      expect(circleFor(step.label).querySelector("svg")).not.toBeNull()
      expect(screen.getByText(step.label)).not.toHaveClass("gradient-text")
    })
  })
})
