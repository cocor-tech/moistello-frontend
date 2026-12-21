import React from "react"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CircleContributeForm } from "../circle-contribute-form"

const { wallet, postMock } = vi.hoisted(() => ({
  wallet: {
    address: "GCONTRIBUTORADDRESS" as string | null,
    signMessage: vi.fn(),
  },
  postMock: vi.fn(),
}))

vi.mock("@/hooks/use-multi-wallet", () => ({
  useMultiWallet: () => wallet,
}))

vi.mock("@/lib/api-client", () => ({
  post: postMock,
}))

const baseProps = {
  circleId: "circle-1",
  circleName: "Save Squad",
  contributionAmount: 250,
  currency: "USDC",
}

function renderForm(overrides: Partial<typeof baseProps> = {}) {
  const props = { ...baseProps, ...overrides }
  return render(<CircleContributeForm {...props} />)
}

beforeEach(() => {
  vi.clearAllMocks()
  wallet.address = "GCONTRIBUTORADDRESS"
  wallet.signMessage.mockResolvedValue("signed-xdr-payload")
  postMock.mockResolvedValue({})
})

describe("CircleContributeForm", () => {
  it("renders the circle summary, contribution amount and warning", () => {
    renderForm()

    expect(
      screen.getByRole("heading", { name: "Save Squad" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Confirm your contribution")).toBeInTheDocument()
    expect(screen.getAllByText("250 USDC").length).toBeGreaterThan(0)
    expect(
      screen.getByText(/You are about to contribute/),
    ).toBeInTheDocument()
    expect(screen.getByText("Confirm & Sign")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })

  it("calls onCancel when the cancel button is clicked", async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    renderForm({ onCancel })

    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it("submits, signs and verifies the contribution on the happy path", async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    renderForm({ onSuccess })

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(postMock).toHaveBeenCalledTimes(2)

    const [firstPath, firstPayload, firstOptions] = postMock.mock.calls[0]
    expect(firstPath).toBe("/api/contributions")
    expect(firstPayload).toMatchObject({
      circleId: "circle-1",
      amount: 250,
      currency: "USDC",
      walletAddress: "GCONTRIBUTORADDRESS",
      idempotencyKey: expect.any(String),
    })
    expect(firstOptions).toEqual({
      headers: { "x-idempotency-key": expect.any(String) },
    })

    expect(wallet.signMessage).toHaveBeenCalledWith(
      "Moistello Contribution: 250 USDC to Save Squad (circle: circle-1)",
    )

    const [secondPath, secondPayload] = postMock.mock.calls[1]
    expect(secondPath).toBe("/api/contributions/verify")
    expect(secondPayload).toEqual({
      circleId: "circle-1",
      signedXdr: "signed-xdr-payload",
      walletAddress: "GCONTRIBUTORADDRESS",
    })

    expect(
      screen.getByText(
        "Contribution of 250 USDC to Save Squad confirmed.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/No wallet connected/)).not.toBeInTheDocument()
  })

  it("announces progress while the submission is in flight", async () => {
    const user = userEvent.setup()
    let releasePost: (value: unknown) => void = () => {}
    postMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releasePost = resolve
        }),
    )

    renderForm()

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    expect(
      await screen.findByText("Submitting your contribution…"),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Confirm & Sign/ }),
    ).toBeDisabled()

    releasePost({})
    expect(
      await screen.findByText("Contribution of 250 USDC to Save Squad confirmed."),
    ).toBeInTheDocument()
  })

  it("blocks a second submission while one is already pending", async () => {
    const user = userEvent.setup()
    let releasePost: (value: unknown) => void = () => {}
    postMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releasePost = resolve
        }),
    )

    renderForm()
    const confirm = screen.getByRole("button", { name: /Confirm & Sign/ })

    await user.click(confirm)
    fireEvent.click(confirm)
    fireEvent.click(confirm)

    releasePost({})

    expect(
      await screen.findByText("Contribution of 250 USDC to Save Squad confirmed."),
    ).toBeInTheDocument()
    const createCalls = postMock.mock.calls.filter(
      ([path]) => path === "/api/contributions",
    )
    expect(createCalls).toHaveLength(1)
    expect(wallet.signMessage).toHaveBeenCalledTimes(1)
  })

  it("reports a missing wallet instead of calling the API", async () => {
    const user = userEvent.setup()
    wallet.address = null
    const onSuccess = vi.fn()
    renderForm({ onSuccess })

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    expect(
      await screen.findAllByText(
        "No wallet connected. Please connect a wallet first.",
      ),
    ).not.toHaveLength(0)
    expect(postMock).not.toHaveBeenCalled()
    expect(wallet.signMessage).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("surfaces API failures in the alert and live region", async () => {
    const user = userEvent.setup()
    postMock.mockRejectedValueOnce(new Error("network down"))
    const onSuccess = vi.fn()
    renderForm({ onSuccess })

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    expect(await screen.findAllByText("network down")).not.toHaveLength(0)
    expect(screen.getByRole("status")).toHaveTextContent("network down")
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("falls back to a generic message for non-Error rejections", async () => {
    const user = userEvent.setup()
    postMock.mockRejectedValueOnce("totally not an error")
    renderForm()

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    expect(
      await screen.findAllByText(
        "Failed to process contribution. Please try again.",
      ),
    ).not.toHaveLength(0)
  })

  it("reports a failed wallet signature", async () => {
    const user = userEvent.setup()
    wallet.signMessage.mockRejectedValueOnce(new Error("user declined"))
    const onSuccess = vi.fn()
    renderForm({ onSuccess })

    await user.click(screen.getByRole("button", { name: /Confirm & Sign/ }))

    expect(await screen.findAllByText("user declined")).not.toHaveLength(0)
    expect(onSuccess).not.toHaveBeenCalled()
    expect(postMock).toHaveBeenCalledTimes(1)
  })

  it("does not render an error banner before a failure happens", () => {
    renderForm()

    expect(screen.getByRole("status")).toHaveTextContent("")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
