import React from "react"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PublicProfileView } from "../PublicProfileView"
import type { PublicProfile } from "@/lib/profile/public-profile"

function buildProfile(
  overrides: Partial<PublicProfile> = {},
): PublicProfile {
  return {
    handle: "ada-lovelace",
    displayName: "Ada Lovelace",
    bio: "Building saving circles on Stellar.",
    moiScore: 412,
    countryCode: "NG",
    createdAt: "2023-12-01T12:00:00.000Z",
    avatarIpfsHash: "QmAvatarHash000",
    twitterUrl: "https://twitter.com/ada",
    githubUrl: "https://github.com/ada",
    walletAddressPreview: "GABC12...WXYZ",
    ...overrides,
  }
}

describe("PublicProfileView", () => {
  it("renders the public projection of a profile", () => {
    render(<PublicProfileView profile={buildProfile()} />)

    const article = screen.getByTestId("public-profile")
    expect(article).toHaveAttribute("data-handle", "ada-lovelace")

    expect(screen.getByText("A")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Ada Lovelace" }),
    ).toBeInTheDocument()
    expect(screen.getByText("@ada-lovelace")).toBeInTheDocument()

    expect(screen.getByText("MoiScore 412")).toBeInTheDocument()
    expect(screen.getByText("GABC12...WXYZ")).toBeInTheDocument()
    expect(screen.getByText("NG")).toBeInTheDocument()
    expect(screen.getByText("Joined Dec 1, 2023")).toBeInTheDocument()

    expect(screen.getByText("Building saving circles on Stellar.")).toBeInTheDocument()
  })

  it("labels the bio and social sections for assistive tech", () => {
    render(<PublicProfileView profile={buildProfile()} />)

    expect(screen.getByRole("heading", { name: /About/ })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: /Elsewhere/ })).toBeInTheDocument()
    expect(screen.getByRole("region", { name: /About/ })).toBeInTheDocument()
  })

  it("links out to social profiles in a new tab without an opener", () => {
    render(<PublicProfileView profile={buildProfile()} />)

    const twitter = screen.getByRole("link", { name: "Twitter" })
    expect(twitter).toHaveAttribute("href", "https://twitter.com/ada")
    expect(twitter).toHaveAttribute("target", "_blank")
    expect(twitter).toHaveAttribute("rel", "noopener noreferrer")

    expect(
      screen.getByRole("link", { name: "GitHub" }),
    ).toHaveAttribute("href", "https://github.com/ada")
  })

  it("falls back to a placeholder bio and drops absent optional pills", () => {
    const { container } = render(
      <PublicProfileView
        profile={buildProfile({
          bio: "",
          countryCode: null,
          walletAddressPreview: null,
          twitterUrl: null,
          githubUrl: null,
          createdAt: "",
        })}
      />,
    )

    expect(
      screen.getByText("This member has not added a bio yet."),
    ).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: /Elsewhere/ })).toBeNull()
    expect(screen.queryByRole("link")).toBeNull()
    expect(screen.queryByText(/Joined /)).toBeNull()
    expect(screen.queryByText("NG")).toBeNull()
    expect(screen.queryByText("GABC12...WXYZ")).toBeNull()
    expect(
      container.querySelector('[data-testid="public-profile"]'),
    ).toHaveAttribute("data-handle", "ada-lovelace")
  })

  it("uses the default avatar glyph when the display name is empty", () => {
    render(
      <PublicProfileView profile={buildProfile({ displayName: "" })} />,
    )

    expect(screen.getByText("M")).toBeInTheDocument()
    expect(screen.getByText("@ada-lovelace")).toBeInTheDocument()
  })

  it("merges a caller className onto the layout classes", () => {
    render(
      <PublicProfileView profile={buildProfile()} className="extra-spacing" />,
    )

    const article = screen.getByTestId("public-profile")
    expect(article.className).toContain("max-w-2xl")
    expect(article.className).toContain("extra-spacing")
  })
})
