import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { Input } from "../input"

describe("Input", () => {
  it("renders a labeled input and accepts user input", async () => {
    const user = userEvent.setup()
    render(<Input label="Email" defaultValue="old@example.com" />)

    const input = screen.getByRole("textbox", { name: "Email" })
    await user.clear(input)
    await user.type(input, "new@example.com")

    expect(input).toHaveValue("new@example.com")
  })

  it("associates an error with the input and hides the hint", () => {
    render(
      <Input
        label="Email"
        hint="We'll never share your email."
        error="Enter a valid email address."
      />,
    )

    const input = screen.getByRole("textbox", { name: "Email" })
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAccessibleDescription("Enter a valid email address.")
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    )
    expect(
      screen.queryByText("We'll never share your email."),
    ).not.toBeInTheDocument()
  })
})
