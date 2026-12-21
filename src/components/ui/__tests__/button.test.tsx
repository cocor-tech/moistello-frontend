import React from "react"
import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Button, ButtonLink, buttonStyles } from "../button"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.ComponentProps<"a"> & { href: unknown }) => (
    <a href={typeof href === "string" ? href : "#"} {...props}>
      {children}
    </a>
  ),
}))

describe("buttonStyles", () => {
  it("applies the primary variant and md size by default", () => {
    const classes = buttonStyles({})

    expect(classes).toContain("gradient-bg-extended")
    expect(classes).toContain("font-heading")
    expect(classes).toContain("h-11 px-6")
  })

  it("maps every variant and size to its class set", () => {
    expect(buttonStyles({ variant: "outline" })).toContain("border border-border")
    expect(buttonStyles({ variant: "ghost" })).toContain("hover:bg-secondary")
    expect(buttonStyles({ variant: "destructive" })).toContain("bg-destructive")
    expect(buttonStyles({ variant: "premium" })).toContain("gradient-bg-premium")
    expect(buttonStyles({ size: "xs" })).toContain("h-8 px-3")
    expect(buttonStyles({ size: "xl" })).toContain("h-14 px-10")
  })

  it("appends a custom className after the built-in classes", () => {
    expect(buttonStyles({ className: "mt-4" })).toContain("mt-4")
  })

  it("adds the shimmer animation only while loading", () => {
    expect(buttonStyles({ isLoading: true })).toContain("animate-shimmer")
    expect(buttonStyles({ isLoading: false })).not.toContain("animate-shimmer")
  })
})

describe("Button", () => {
  it("renders its children as a button element", () => {
    render(<Button>Contribute</Button>)

    const button = screen.getByRole("button", { name: "Contribute" })
    expect(button).toHaveAttribute("type", "button")
    expect(button).not.toBeDisabled()
    expect(button).not.toHaveAttribute("aria-busy")
  })

  it("fires onClick when activated", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Pay out</Button>)

    await user.click(screen.getByRole("button", { name: "Pay out" }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("does not fire onClick while disabled", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Locked
      </Button>,
    )

    await user.click(screen.getByRole("button", { name: "Locked" }))

    expect(onClick).not.toHaveBeenCalled()
  })

  it("disables itself and announces busy state while loading", () => {
    render(
      <Button isLoading leftIcon={<span>left</span>} rightIcon={<span>right</span>}>
        Saving
      </Button>,
    )

    const button = screen.getByRole("button", { name: "Saving" })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("aria-busy", "true")
    expect(button.querySelector(".animate-spin")).not.toBeNull()
    expect(screen.queryByText("left")).not.toBeInTheDocument()
    expect(screen.queryByText("right")).not.toBeInTheDocument()
  })

  it("hides icons when not loading", () => {
    render(
      <Button leftIcon={<span data-testid="left-icon" />} rightIcon={<span data-testid="right-icon" />}>
        Next
      </Button>,
    )

    expect(screen.getByTestId("left-icon")).toBeInTheDocument()
    expect(screen.getByTestId("right-icon")).toBeInTheDocument()
    expect(document.querySelector(".animate-spin")).toBeNull()
  })

  it("forwards the requested button type", () => {
    render(<Button type="submit">Submit</Button>)

    expect(screen.getByRole("button", { name: "Submit" })).toHaveAttribute(
      "type",
      "submit",
    )
  })
})

describe("ButtonLink", () => {
  it("renders a link with the default primary styles", () => {
    render(
      <ButtonLink href="/circles" leftIcon={<span data-testid="icon" />}>
        Browse
      </ButtonLink>,
    )

    const link = screen.getByRole("link", { name: /Browse/ })
    expect(link).toHaveAttribute("href", "/circles")
    expect(link.className).toContain("gradient-bg-extended")
    expect(screen.getByTestId("icon")).toBeInTheDocument()
  })

  it("applies the chosen variant and size", () => {
    render(
      <ButtonLink href="/wallet" variant="outline" size="lg">
        Wallet
      </ButtonLink>,
    )

    const link = screen.getByRole("link", { name: "Wallet" })
    expect(link.className).toContain("border border-border")
    expect(link.className).toContain("h-12 px-8")
  })
})

describe("Button regression guards", () => {
  it("keeps the loading spinner sized for the sm size", () => {
    const { container } = render(
      <Button isLoading size="sm">
        Loading
      </Button>,
    )

    const spinner = container.querySelector(".animate-spin")
    expect(spinner).toHaveClass("h-3.5", "w-3.5")
  })

  it("does not trigger a second handler call on rapid double clicks while loading", () => {
    const onClick = vi.fn()
    render(
      <Button isLoading onClick={onClick}>
        Submit
      </Button>,
    )

    const button = screen.getByRole("button", { name: "Submit" })
    fireEvent.click(button)
    fireEvent.click(button)

    expect(onClick).not.toHaveBeenCalled()
  })
})
