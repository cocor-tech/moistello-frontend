import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useWithdrawWizard } from "../use-withdraw-wizard"

const mockGet = vi.fn()
const mockPost = vi.fn()
vi.mock("@/lib/api-client", () => ({
  get: (...args: unknown[]) => mockGet(...args),
  post: (...args: unknown[]) => mockPost(...args),
}))

const mockAddToast = vi.fn()
vi.mock("@/stores/ui-store", () => ({
  useUIStore: (selector: (s: { addToast: typeof mockAddToast }) => unknown) =>
    selector({ addToast: mockAddToast }),
}))

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const quoteFor = (ngn: number) => ({
  data: { estimatedNgn: ngn, rate: 1500, spread: 1.5, yellowCardAddress: "G...", withdrawId: `w-${ngn}` },
})

async function setup() {
  const hook = renderHook(() => useWithdrawWizard())
  await waitFor(() => expect(hook.result.current.wallets).toHaveLength(2))
  act(() => {
    hook.result.current.setSelectedBank("044")
    hook.result.current.setAccountNumber("0123456789")
    hook.result.current.setAccountName("Ada Lovelace")
    hook.result.current.setAmountUsdc("10")
  })
  return hook
}

describe("useWithdrawWizard stale quote handling", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGet.mockResolvedValue({ data: { usdc: "100", xlm: "0" } })
  })

  it("discards a quote response that arrives after the amount was edited", async () => {
    const { result } = await setup()
    const pending = deferred<unknown>()
    mockPost.mockReturnValueOnce(pending.promise)

    let request!: Promise<void>
    act(() => { request = result.current.handleGetQuote() })
    act(() => { result.current.setAmountUsdc("25") })

    await act(async () => {
      pending.resolve(quoteFor(15000))
      await request
    })

    expect(result.current.quote).toBeNull()
    expect(result.current.step).toBe("wallet")
    expect(result.current.loading).toBe(false)
  })

  it("keeps only the newest response when two quotes race", async () => {
    const { result } = await setup()
    const slow = deferred<unknown>()
    const fast = deferred<unknown>()
    mockPost.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise)

    let first!: Promise<void>
    let second!: Promise<void>
    act(() => { first = result.current.handleGetQuote() })
    act(() => { result.current.setAmountUsdc("25") })
    act(() => { second = result.current.handleGetQuote() })

    await act(async () => {
      fast.resolve(quoteFor(37500))
      await second
    })
    await act(async () => {
      slow.resolve(quoteFor(15000))
      await first
    })

    expect(result.current.quote?.estimatedNgn).toBe(37500)
    expect(result.current.step).toBe("confirm")
  })

  it("ignores an error from a superseded request", async () => {
    const { result } = await setup()
    const pending = deferred<unknown>()
    mockPost.mockReturnValueOnce(pending.promise)

    let request!: Promise<void>
    act(() => { request = result.current.handleGetQuote() })
    act(() => { result.current.setAmountUsdc("30") })
    await act(async () => {
      pending.reject(new Error("rate expired"))
      await request
    })

    expect(result.current.errMsg).toBe("")
  })

  it("clears a shown quote once its inputs change", async () => {
    const { result } = await setup()
    mockPost.mockResolvedValueOnce(quoteFor(15000))
    await act(async () => { await result.current.handleGetQuote() })
    expect(result.current.quote).not.toBeNull()

    act(() => { result.current.setAmountUsdc("11") })
    expect(result.current.quote).toBeNull()
  })
})
