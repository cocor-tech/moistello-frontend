import React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"

import { CommunityStepDetails } from "../community-step-details"
import { initialCircleForm } from "@/lib/circles/circle-creation"
import type { CircleFormData } from "@/types"

function Harness({
  initial,
  errors = {},
  onChange,
}: {
  initial: CircleFormData
  errors?: Record<string, string>
  onChange?: (data: CircleFormData) => void
}) {
  const [formData, setFormData] = React.useState(initial)
  React.useEffect(() => {
    onChange?.(formData)
  }, [formData, onChange])
  return <CommunityStepDetails formData={formData} setFormData={setFormData} errors={errors} />
}

const communityForm = (): CircleFormData => initialCircleForm("community-1")

describe("CommunityStepDetails", () => {
  it("renders the details fields with the current form values", () => {
    render(
      <Harness
        initial={{
          ...communityForm(),
          name: "Lagos Traders",
          description: "Weekly market savings",
          maxMembers: 12,
          startDate: "2027-01-05T09:00",
        }}
      />,
    )

    expect(screen.getByText("Circle Details")).toBeInTheDocument()
    expect(screen.getByLabelText("Circle Name")).toHaveValue("Lagos Traders")
    expect(screen.getByLabelText("Description (optional)")).toHaveValue("Weekly market savings")
    expect(screen.getByLabelText("Max Members")).toHaveValue(12)
    expect(screen.getByLabelText("Start Date")).toHaveValue("2027-01-05T09:00")
  })

  it("defaults to Community Open when requiresInvite is false", () => {
    render(<Harness initial={communityForm()} />)

    expect(screen.getByRole("group", { name: "Access Type" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Community Open/ })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: /Community Private/ })).toHaveAttribute("aria-pressed", "false")
  })

  it("toggles requiresInvite when switching access type", () => {
    const onChange = vi.fn()
    render(<Harness initial={communityForm()} onChange={onChange} />)

    fireEvent.click(screen.getByRole("button", { name: /Community Private/ }))
    expect(screen.getByRole("button", { name: /Community Private/ })).toHaveAttribute("aria-pressed", "true")
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ requiresInvite: true }))

    fireEvent.click(screen.getByRole("button", { name: /Community Open/ }))
    expect(screen.getByRole("button", { name: /Community Open/ })).toHaveAttribute("aria-pressed", "true")
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ requiresInvite: false }))
  })

  it("writes typed values back into the form data", () => {
    const onChange = vi.fn()
    render(<Harness initial={communityForm()} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText("Circle Name"), { target: { value: "Ajo Circle" } })
    fireEvent.change(screen.getByLabelText("Description (optional)"), { target: { value: "Family savings" } })
    fireEvent.change(screen.getByLabelText("Max Members"), { target: { value: "8" } })
    fireEvent.change(screen.getByLabelText("Start Date"), { target: { value: "2027-02-01T10:30" } })

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        name: "Ajo Circle",
        description: "Family savings",
        maxMembers: 8,
        startDate: "2027-02-01T10:30",
      }),
    )
  })

  it("shows validation errors and marks the fields invalid", () => {
    render(
      <Harness
        initial={communityForm()}
        errors={{ name: "Circle name is required", maxMembers: "Must be between 2 and 100" }}
      />,
    )

    expect(screen.getByText("Circle name is required")).toBeInTheDocument()
    expect(screen.getByText("Must be between 2 and 100")).toBeInTheDocument()
    expect(screen.getByLabelText("Circle Name")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByLabelText("Max Members")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByLabelText("Description (optional)")).not.toHaveAttribute("aria-invalid")
  })

  it("treats a missing description as an empty string", () => {
    render(<Harness initial={{ ...communityForm(), description: undefined }} />)
    expect(screen.getByLabelText("Description (optional)")).toHaveValue("")
  })
})
