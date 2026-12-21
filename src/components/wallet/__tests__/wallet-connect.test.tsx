import React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"

import { WalletConnect } from "../wallet-connect"

const ADDRESS = "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"

const state = vi.hoisted(() => ({
  isOnline: true,
  hasMounted: true,
  connection: {
    isConnected: false,
    isConnecting: false,
    error: null as string | null,
    address: null as string | null,
  },
  connect: vi.fn(),
}))

vi.mock("@/hooks/use-online-status", () => ({
  useOnlineStatus: () => state.isOnline,
}))

vi.mock("@/hooks/use-wallet-environment", () => ({
  useWalletEnvironment: () => ({ hasMounted: state.hasMounted }),
}))

vi.mock("@/hooks/use-multi-wallet", () => ({
  useMultiWalletConnection: () => ({ ...state.connection, activeAdapter: null }),
}))

vi.mock("@/stores/multi-wallet-store", () => ({
  useMultiWalletStore: (selector: (s: { connect: typeof state.connect }) => unknown) =>
    selector({ connect: state.connect }),
}))

const connectButton = () => screen.getByRole("button")

beforeEach(() => {
  state.isOnline = true
  state.hasMounted = true
  state.connection = { isConnected: false, isConnecting: false, error: null, address: null }
  state.connect.mockReset()
  state.connect.mockResolvedValue(undefined)
})

describe("WalletConnect", () => {
  it("renders the connect button when disconnected", () => {
    render(<WalletConnect />)
    expect(connectButton()).toHaveTextContent("Connect Wallet")
    expect(connectButton()).toBeEnabled()
  })

  it("connects to Freighter on click", async () => {
    render(<WalletConnect />)
    fireEvent.click(connectButton())
    await waitFor(() => expect(state.connect).toHaveBeenCalledWith("freighter"))
    expect(screen.queryByText(/Failed/)).not.toBeInTheDocument()
  })

  it("shows the truncated address once connected", () => {
    state.connection = { isConnected: true, isConnecting: false, error: null, address: ADDRESS }
    render(<WalletConnect className="nav-wallet" />)

    expect(screen.getByText(`${ADDRESS.slice(0, 6)}...${ADDRESS.slice(-4)}`)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("keeps the disconnected markup until mounted, even with a restored session", () => {
    state.hasMounted = false
    state.connection = { isConnected: true, isConnecting: true, error: "stale", address: ADDRESS }
    render(<WalletConnect />)

    expect(connectButton()).toHaveTextContent("Connect Wallet")
    expect(screen.queryByText("stale")).not.toBeInTheDocument()
  })

  it("shows a busy, disabled button while connecting", () => {
    state.connection = { ...state.connection, isConnecting: true }
    render(<WalletConnect />)

    expect(connectButton()).toHaveTextContent("Connecting...")
    expect(connectButton()).toBeDisabled()
    expect(connectButton()).toHaveAttribute("aria-busy", "true")
  })

  it("disables the button and shows a banner when offline", () => {
    state.isOnline = false
    render(<WalletConnect />)

    expect(connectButton()).toHaveTextContent("Offline")
    expect(connectButton()).toBeDisabled()
    expect(screen.getByText(/You're offline/)).toBeInTheDocument()
  })

  it("explains when Freighter is not installed", async () => {
    state.connect.mockRejectedValue(new Error("Freighter not installed"))
    render(<WalletConnect />)

    fireEvent.click(connectButton())
    expect(await screen.findByText(/Freighter wallet is not installed/)).toBeInTheDocument()
  })

  it("surfaces other error messages from the wallet", async () => {
    state.connect.mockRejectedValue(new Error("User rejected the request"))
    render(<WalletConnect />)

    fireEvent.click(connectButton())
    expect(await screen.findByText("User rejected the request")).toBeInTheDocument()
  })

  it("falls back to a generic message for an Error without a message", async () => {
    state.connect.mockRejectedValue(new Error(""))
    render(<WalletConnect />)

    fireEvent.click(connectButton())
    expect(await screen.findByText("Failed to connect wallet.")).toBeInTheDocument()
  })

  it("maps a network_offline error code to the offline message", async () => {
    state.connect.mockRejectedValue({ code: "network_offline" })
    render(<WalletConnect />)

    fireEvent.click(connectButton())
    expect(
      await screen.findByText("You are offline. Please check your internet connection and try again."),
    ).toBeInTheDocument()
  })

  it("uses a generic message for unknown non-Error rejections", async () => {
    state.connect.mockRejectedValue("boom")
    render(<WalletConnect />)

    fireEvent.click(connectButton())
    expect(await screen.findByText("Failed to connect wallet.")).toBeInTheDocument()
  })

  it("shows the store error when there is no local error", () => {
    state.connection = { ...state.connection, error: "Session expired" }
    render(<WalletConnect />)
    expect(screen.getByText("Session expired")).toBeInTheDocument()
  })
})
