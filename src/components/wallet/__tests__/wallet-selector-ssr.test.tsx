/**
 * SSR safety for WalletSelector: server and hydration render the disconnected
 * state, never touching browser-only wallet APIs during render.
 */
import { act } from "react"
import { renderToString } from "react-dom/server"
import { hydrateRoot } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WalletSelector } from "../wallet-selector"

const ADDRESS = "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"

vi.mock("@/hooks/use-multi-wallet", () => ({
  useMultiWalletConnection: () => ({
    isConnected: true,
    isConnecting: false,
    error: null,
    address: ADDRESS,
    activeAdapter: null,
  }),
}))

const storeState = {
  detectedWallets: [
    { id: "walletconnect", name: "WalletConnect", status: "detected", category: "mobile" },
    { id: "freighter", name: "Freighter", status: "detected", category: "extension" },
  ],
  isScanning: false,
  activeWalletId: "freighter",
  isSelectorOpen: false,
  setSelectorOpen: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
}

vi.mock("@/stores/multi-wallet-store", () => ({
  useMultiWalletStore: (selector: (s: typeof storeState) => unknown) => selector(storeState),
}))

vi.mock("@/stores/walletconnect-store", () => ({
  useWalletConnectStore: (selector: (s: any) => unknown) => selector({
    pairingUri: null, pairingState: "idle", pairingError: null,
    setPairingUri: vi.fn(), setPairingError: vi.fn(), reset: vi.fn(), setPairingState: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-online-status", () => ({ useOnlineStatus: () => true }))
vi.mock("@/lib/formatters", () => ({ formatAddress: (a: string) => a.slice(0, 4) + "…" + a.slice(-4) }))
vi.mock("next/dynamic", () => ({
  default: () => () => null,
}))

afterEach(() => {
  document.body.innerHTML = ""
})

describe("WalletSelector SSR disconnected state (#961)", () => {
  it("server-renders disconnected CTA, not restored address", () => {
    const html = renderToString(<WalletSelector />)
    expect(html).toContain("Connect Wallet")
    expect(html).not.toContain(ADDRESS.slice(-4))
  })

  it("hydrates without warnings then shows connected state", async () => {
    const html = renderToString(<WalletSelector />)
    const container = document.createElement("div")
    container.innerHTML = html
    document.body.appendChild(container)

    const errors = vi.spyOn(console, "error").mockImplementation(() => {})
    await act(async () => {
      hydrateRoot(container, <WalletSelector />)
    })

    expect(errors.mock.calls.some((args) => /hydrat/i.test(String(args[0])))).toBe(false)
    expect(container.textContent).not.toContain("Connect Wallet")
    expect(container.textContent).toContain(ADDRESS.slice(-4))
  })
})
