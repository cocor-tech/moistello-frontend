import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PublicProfileView } from "../PublicProfileView"
import type { PublicProfile } from "@/lib/profile/public-profile"

const FULL: PublicProfile = {
  handle: "ada",
  displayName: "Ada Lovelace",
  bio: "Analytical engine enthusiast.",
  moiScore: 742,
  countryCode: "GB",
  createdAt: "2024-03-15T12:00:00.000Z",
  avatarIpfsHash: null,
  twitterUrl: "https://twitter.com/ada",
  githubUrl: "https://github.com/ada",
  walletAddressPreview: "GABC…WXYZ",
}

const MINIMAL: PublicProfile = {
  ...FULL,
  bio: "",
  countryCode: null,
  twitterUrl: null,
  githubUrl: null,
  walletAddressPreview: null,
  createdAt: "",
}

describe("PublicProfileView", () => {
  it("renders the identity, score and metadata of a complete profile", () => {
    render(<PublicProfileView profile={FULL} />)

    const root = screen.getByTestId("public-profile")
    expect(root).toHaveAttribute("data-handle", "ada")
    expect(screen.getByRole("heading", { level: 1, name: "Ada Lovelace" })).toBeInTheDocument()
    expect(screen.getByText("@ada")).toBeInTheDocument()
    expect(screen.getByText("MoiScore 742")).toBeInTheDocument()
    expect(screen.getByText("GABC…WXYZ")).toBeInTheDocument()
    expect(screen.getByText("GB")).toBeInTheDocument()
    expect(screen.getByText(/^Joined /)).toBeInTheDocument()
    expect(screen.getByText("Analytical engine enthusiast.")).toBeInTheDocument()
    // Avatar fallback is the first letter of the display name.
    expect(within(root).getByText("A")).toBeInTheDocument()
  })

  it("renders social links that open safely in a new tab", () => {
    render(<PublicProfileView profile={FULL} />)

    const twitter = screen.getByRole("link", { name: "Twitter" })
    const github = screen.getByRole("link", { name: "GitHub" })
    expect(twitter).toHaveAttribute("href", "https://twitter.com/ada")
    expect(github).toHaveAttribute("href", "https://github.com/ada")
    for (const link of [twitter, github]) {
      expect(link).toHaveAttribute("target", "_blank")
      expect(link.getAttribute("rel")).toContain("noopener")
      expect(link.getAttribute("rel")).toContain("noreferrer")
    }
  })

  it("falls back gracefully when optional fields are missing", () => {
    render(<PublicProfileView profile={MINIMAL} />)

    expect(screen.getByText("This member has not added a bio yet.")).toBeInTheDocument()
    expect(screen.queryByText("GB")).not.toBeInTheDocument()
    expect(screen.queryByText(/^Joined /)).not.toBeInTheDocument()
    expect(screen.queryByText("Elsewhere")).not.toBeInTheDocument()
    expect(screen.queryAllByRole("link")).toHaveLength(0)
  })

  it("renders only the links that are present", () => {
    render(<PublicProfileView profile={{ ...FULL, twitterUrl: null }} />)

    expect(screen.queryByRole("link", { name: "Twitter" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "GitHub" })).toBeInTheDocument()
  })

  it("uses a placeholder initial when the display name is empty and never shows private fields", () => {
    const { container } = render(<PublicProfileView profile={{ ...FULL, displayName: "" }} className="custom" />)

    expect(screen.getByTestId("public-profile")).toHaveClass("custom")
    expect(screen.getByText("M")).toBeInTheDocument()
    const text = container.textContent ?? ""
    expect(text).not.toMatch(/email|phone/i)
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })
})
