/**
 * profile-preview-modal.test.tsx
 *
 * Component tests for <ProfilePreviewModal> covering:
 *  - rendering the modal with public profile view when open
 *  - privacy notice and share link input
 *  - fallback message when user profile data is empty
 *  - closing and opening the public page / copy behaviors
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ProfilePreviewModal } from "../ProfilePreviewModal";

const mockUser = {
  id: "usr-123",
  displayName: "Satoshi Nakamoto",
  handle: "satoshi",
  moiScore: 850,
  bio: "Building decentralized savings.",
  walletAddressPreview: "GABC...XYZ",
  countryCode: "CH",
  createdAt: "2025-01-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ProfilePreviewModal", () => {
  it("renders nothing when closed", () => {
    render(
      <ProfilePreviewModal isOpen={false} onClose={vi.fn()} user={mockUser} />
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders public profile preview, privacy notice, and share link when open", () => {
    const onClose = vi.fn();
    render(
      <ProfilePreviewModal isOpen={true} onClose={onClose} user={mockUser} />
    );

    expect(screen.getByRole("dialog", { name: /public profile preview/i })).toBeInTheDocument();
    expect(
      screen.getByText(
        /this is exactly what an unauthenticated visitor sees\. your email, phone/i
      )
    ).toBeInTheDocument();

    // PublicProfileView rendering check
    expect(screen.getByTestId("public-profile")).toBeInTheDocument();
    expect(screen.getByText("Satoshi Nakamoto")).toBeInTheDocument();
    expect(screen.getByText("@satoshi")).toBeInTheDocument();

    // Share link input
    const shareInput = screen.getByLabelText(/share link/i);
    expect(shareInput).toBeInTheDocument();
    expect(shareInput).toHaveValue(expect.stringContaining("/u/satoshi"));

    // Open public page button
    expect(
      screen.getByRole("button", { name: /open public page/i })
    ).toBeInTheDocument();
  });

  it("renders fallback message when user profile data is empty or missing", () => {
    render(
      <ProfilePreviewModal isOpen={true} onClose={vi.fn()} user={null} />
    );

    expect(
      screen.getByText(/there is no profile data to preview yet\./i)
    ).toBeInTheDocument();
  });

  it("calls onClose when the modal close button is clicked", () => {
    const onClose = vi.fn();
    render(
      <ProfilePreviewModal isOpen={true} onClose={onClose} user={mockUser} />
    );

    const closeBtn = screen.getByRole("button", { name: /close dialog/i });
    fireEvent.click(closeBtn);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
