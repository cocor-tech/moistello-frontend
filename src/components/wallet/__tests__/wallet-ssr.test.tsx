/**
 * Wallet components must render a stable, disconnected snapshot on the server
 * and during hydration, then reveal client-only state (restored connection,
 * hardware/mobile capability) from effects.
 */
import { act } from "react"
import { renderToString } from "react-dom/server"
import { hydrateRoot } from "react-dom/client"
import { renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WalletConnect } from "../wallet-connect"
import {
  __resetWalletEnvironmentCache,
  SSR_WALLET_ENVIRONMENT,
  detectWalletEnvironment,
  useWalletEnvironment,
} from "@/hooks/use-wallet-environment"

const ADDRESS = "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"

// Simulate a session restored from browser storage: the client store says
// "connected" from its very first render, which the server can never know.
vi.mock("@/hooks/use-multi-wallet", () => ({
  useMultiWalletConnection: () => ({
    isConnected: true,
    isConnecting: false,
    error: null,
    address: ADDRESS,
    activeAdapter: null,
  }),
}))

vi.mock("@/stores/multi-wallet-store", () => ({
  useMultiWalletStore: (selector: (s: { connect: () => Promise<void> }) => unknown) =>
    selector({ connect: vi.fn() }),
}))

afterEach(() => {
  __resetWalletEnvironmentCache()
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

describe("WalletConnect SSR", () => {
  it("server-renders the disconnected state even when a session exists", () => {
    const html = renderToString(<WalletConnect />)
    expect(html).toContain("Connect Wallet")
    expect(html).not.toContain(ADDRESS.slice(0, 4) + "…")
  })

  it("hydrates without a mismatch, then shows the restored connection", async () => {
    const html = renderToString(<WalletConnect />)
    const container = document.createElement("div")
    container.innerHTML = html
    document.body.appendChild(container)

    const errors = vi.spyOn(console, "error").mockImplementation(() => {})
    const recoverable: unknown[] = []
    await act(async () => {
      hydrateRoot(container, <WalletConnect />, {
        onRecoverableError: (err) => recoverable.push(err),
      })
    })

    expect(recoverable).toEqual([])
    expect(
      errors.mock.calls.some((args) => /hydrat/i.test(String(args[0]))),
    ).toBe(false)
    expect(container.textContent).not.toContain("Connect Wallet")
    expect(container.textContent).toContain(ADDRESS.slice(-4))
  })
})

describe("useWalletEnvironment", () => {
  it("does not touch navigator while rendering on the server", () => {
    const uaSpy = vi.spyOn(window.navigator, "userAgent", "get")
    function Probe() {
      const env = useWalletEnvironment()
      return <span>{env.isMobileBrowser ? "mobile" : "desktop"}</span>
    }
    expect(renderToString(<Probe />)).toContain("desktop")
    expect(uaSpy).not.toHaveBeenCalled()
  })

  it("starts from the SSR snapshot and detects capabilities after mount", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone)")
    const { result } = renderHook(() => useWalletEnvironment())
    expect(result.current.hasMounted).toBe(true)
    expect(result.current.isMobileBrowser).toBe(true)
  })

  it("detectWalletEnvironment reports hardware transports", () => {
    const nav = { userAgent: "desktop", usb: {}, bluetooth: { requestDevice: () => {} } } as unknown as Navigator
    expect(detectWalletEnvironment(nav)).toMatchObject({
      isWebUSBAvailable: true,
      isWebBLEAvailable: true,
      isHardwareAvailable: true,
      isMobileBrowser: false,
    })
    expect(SSR_WALLET_ENVIRONMENT.hasMounted).toBe(false)
  })
})
