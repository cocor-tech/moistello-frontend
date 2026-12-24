/**
 * Behaviour of public/sw.js documented in content/docs/offline.md (#946).
 * The worker script is evaluated in a sandbox with fake `caches` and `fetch`.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { beforeEach, describe, expect, it, vi } from "vitest"

const SW_SOURCE = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8")
const ORIGIN = "https://app.example"

type Listener = (event: unknown) => void

function createWorker() {
  const stores = new Map<string, Map<string, Response>>()
  const keyOf = (req: Request | string) => (typeof req === "string" ? new URL(req, ORIGIN).href : req.url)
  const caches = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map())
      const store = stores.get(name)!
      return {
        put: async (req: Request | string, res: Response) => { store.set(keyOf(req), res) },
        addAll: async (urls: string[]) => { for (const u of urls) store.set(keyOf(u), new Response(`cached ${u}`)) },
      }
    },
    match: async (req: Request | string) => {
      for (const store of stores.values()) {
        const hit = store.get(keyOf(req))
        if (hit) return hit.clone()
      }
      return undefined
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  }
  const listeners: Record<string, Listener> = {}
  const self = {
    location: { href: ORIGIN },
    addEventListener: (type: string, fn: Listener) => { (listeners[type] ??= []).push(fn) },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
    dispatchEvent: vi.fn(),
  }
  const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
  vm.runInNewContext(SW_SOURCE, {
    self, caches, fetch: fetchMock, Response, Headers, URL, CustomEvent: class {}, console,
  })

  async function install() {
    let done: Promise<unknown> = Promise.resolve()
    for (const fn of listeners.install ?? []) fn({ waitUntil: (p: Promise<unknown>) => { done = p } })
    await done
  }

  /** Dispatches a fetch event; resolves to the response, or null if the SW let it through. */
  async function request(url: string, method = "GET"): Promise<Response | null> {
    let responded: Promise<Response> | null = null
    const req = new Request(new URL(url, ORIGIN).href, { method })
    for (const fn of listeners.fetch ?? []) fn({ request: req, respondWith: (p: Promise<Response>) => { responded = p } })
    const res = responded ? await responded : null
    await new Promise((r) => setTimeout(r, 0)) // let fire-and-forget cache.put settle
    return res
  }

  return { install, request, fetchMock, stores, caches }
}

const offline = () => Promise.reject(new TypeError("Failed to fetch"))

describe("service worker offline behaviour", () => {
  let sw: ReturnType<typeof createWorker>

  beforeEach(async () => {
    sw = createWorker()
    await sw.install()
  })

  it("precaches the home page, favicon and offline page on install", async () => {
    expect([...sw.stores.get("static-v1")!.keys()]).toEqual([
      `${ORIGIN}/`, `${ORIGIN}/favicon.ico`, `${ORIGIN}/offline`,
    ])
  })

  it("lets non-GET requests (contributions, joins, signing) go straight to the network", async () => {
    expect(await sw.request("/api/contributions", "POST")).toBeNull()
    expect(sw.fetchMock).not.toHaveBeenCalled()
  })

  it("serves the last copy of a visited page when offline", async () => {
    sw.fetchMock.mockResolvedValueOnce(new Response("circles v1", { status: 200 }))
    expect(await (await sw.request("/circles"))!.text()).toBe("circles v1")

    sw.fetchMock.mockImplementationOnce(offline)
    expect(await (await sw.request("/circles"))!.text()).toBe("circles v1")
  })

  it("serves the offline page for a page that was never visited", async () => {
    sw.fetchMock.mockImplementationOnce(offline)
    expect(await (await sw.request("/governance"))!.text()).toBe("cached /offline")
  })

  it("returns a 503 text response when even the offline page is not cached", async () => {
    await sw.caches.delete("static-v1")
    sw.fetchMock.mockImplementationOnce(offline)
    const res = (await sw.request("/governance"))!
    expect(res.status).toBe(503)
  })

  it("returns cached /api data offline, else a JSON 503", async () => {
    sw.fetchMock.mockResolvedValueOnce(new Response('{"xlm":"1"}', { status: 200 }))
    await sw.request("/api/wallet/balance?address=G1")

    sw.fetchMock.mockImplementation(offline)
    expect(await (await sw.request("/api/wallet/balance?address=G1"))!.json()).toEqual({ xlm: "1" })

    const miss = (await sw.request("/api/wallet/balance?address=G2"))!
    expect(miss.status).toBe(503)
    expect(await miss.json()).toEqual({ error: "API unavailable offline" })
  })

  it("does not cache failed (non-200) responses", async () => {
    sw.fetchMock.mockResolvedValueOnce(new Response("oops", { status: 500 }))
    await sw.request("/api/circles")
    sw.fetchMock.mockImplementationOnce(offline)
    expect((await sw.request("/api/circles"))!.status).toBe(503)
  })

  it("serves static assets cache-first once fetched", async () => {
    sw.fetchMock.mockResolvedValueOnce(Object.defineProperty(new Response("js", { status: 200 }), "type", { value: "basic" }))
    await sw.request("/_next/static/chunks/app.js")
    sw.fetchMock.mockClear()

    expect(await (await sw.request("/_next/static/chunks/app.js"))!.text()).toBe("js")
    expect(sw.fetchMock).not.toHaveBeenCalled()
  })
})
