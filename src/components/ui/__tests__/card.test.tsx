import React from "react"
import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAccent,
} from "../card"

describe("Card components", () => {
  it("renders basic Card with children and className", () => {
    render(
      <Card className="custom-card-class" data-testid="card">
        Card Content
      </Card>,
    )

    const card = screen.getByTestId("card")
    expect(card).toBeInTheDocument()
    expect(card).toHaveClass("glass")
    expect(card).toHaveClass("rounded-2xl")
    expect(card).toHaveClass("custom-card-class")
    expect(card).toHaveTextContent("Card Content")
  })

  it("renders interactive and premium card variations", () => {
    const { container: interactiveContainer } = render(<Card interactive />)
    const interactiveCard = interactiveContainer.firstElementChild as HTMLElement
    expect(interactiveCard.className).toContain("tilt-hover")
    expect(interactiveCard.className).toContain("cursor-pointer")

    const { container: premiumContainer } = render(<Card premium />)
    const premiumCard = premiumContainer.firstElementChild as HTMLElement
    expect(premiumCard.className).toContain("holo-border")
  })

  it("renders CardHeader, CardTitle, CardDescription, CardContent, CardFooter, and CardAccent correctly", () => {
    render(
      <Card>
        <CardAccent data-testid="card-accent" />
        <CardHeader>
          <CardTitle>Test Title</CardTitle>
          <CardDescription>Test Description</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Main content area</p>
        </CardContent>
        <CardFooter>
          <button type="button">Action Button</button>
        </CardFooter>
      </Card>,
    )

    expect(screen.getByTestId("card-accent")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Test Title" })).toBeInTheDocument()
    expect(screen.getByText("Test Description")).toBeInTheDocument()
    expect(screen.getByText("Main content area")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Action Button" })).toBeInTheDocument()
  })

  it("handles custom className props on subcomponents correctly", () => {
    render(
      <Card>
        <CardHeader className="header-custom" data-testid="header">
          <CardTitle className="title-custom">Title</CardTitle>
          <CardDescription className="desc-custom">Desc</CardDescription>
        </CardHeader>
        <CardContent className="content-custom" data-testid="content">
          Content
        </CardContent>
        <CardFooter className="footer-custom" data-testid="footer">
          Footer
        </CardFooter>
        <CardAccent className="accent-custom" data-testid="accent" />
      </Card>,
    )

    expect(screen.getByTestId("header")).toHaveClass("header-custom")
    expect(screen.getByText("Title")).toHaveClass("title-custom")
    expect(screen.getByText("Desc")).toHaveClass("desc-custom")
    expect(screen.getByTestId("content")).toHaveClass("content-custom")
    expect(screen.getByTestId("footer")).toHaveClass("footer-custom")
    expect(screen.getByTestId("accent")).toHaveClass("accent-custom")
  })
})
