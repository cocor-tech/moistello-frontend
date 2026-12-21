import { readFileSync } from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { describe, expect, it, vi } from "vitest"

/**
 * Executes the real public/sw.js in a sandbox with a fake `self` and Cache
 * Storage, then drives its lifecycle events (#928).
 */
const SW_SOURCE = readFileSync(path.resolve(__dirname, "../../../../public/sw.js"), "utf8")

type Listener = (event: { waitUntil: (p: Promise<unknown>) => void; respondWith?: (r: unknown) => void; request?: Request }) => void

function loadWorker(scriptUrl: string, existingCaches: string[]) {
  const store = new Map<string, Map<string, Response>>(existingCaches.map((n) => [n, new Map()]))
  const listeners: Record<string, Listener> = {}
  const caches = {
    keys: vi.fn(async () => [...store.keys()]),
    delete: vi.fn(async (name: string) => store.delete(name)),
    open: vi.fn(async (name: string) => {
      if (!store.has(name)) store.set(name, new Map())
      const bucket = store.get(name)!
      return {
        match: async (req: Request | string) => bucket.get(typeof req === "string" ? req : req.url),
        put: async (req: Request, res: Response) => void bucket.set(req.url, res),
        addAll: async () => {},
      }
    }),
    // Like the real CacheStorage.match: searches every cache.
    match: vi.fn(async (req: Request | string) => {
      const key = typeof req === "string" ? req : req.url
      for (const bucket of store.values()) if (bucket.has(key)) return bucket.get(key)
      return undefined
    }),
  }
  const self = {
    location: { href: scriptUrl },
    addEventListener: (type: string, fn: Listener) => (listeners[type] = fn),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => {}) },
    dispatchEvent: vi.fn(),
  }
  vm.runInNewContext(SW_SOURCE, { self, caches, URL, Response, Headers, Request, CustomEvent: class {}, fetch: vi.fn() })

  const fire = async (type: string, extra: Record<string, unknown> = {}) => {
    const pending: Promise<unknown>[] = []
    listeners[type]({ waitUntil: (p) => pending.push(p), ...extra })
    await Promise.all(pending)
  }
  return { store, caches, fire, listeners }
}

describe("service worker cache invalidation", () => {
  it("names its caches after the release id from the registration URL", async () => {
    const sw = loadWorker("https://app.test/sw.js?v=rel2", [])
    await sw.fire("install")
    expect([...sw.store.keys()]).toEqual(["moistello-static-rel2"])
  })

  it("deletes caches from previous releases and the legacy v1 caches on activate", async () => {
    const sw = loadWorker("https://app.test/sw.js?v=rel2", [
      "moistello-static-rel1",
      "moistello-dynamic-rel1",
      "moistello-api-rel1",
      "moistello-static-rel2",
      "static-v1",
      "dynamic-v1",
      "api-v1",
      "workbox-precache-other-app",
    ])

    await sw.fire("activate")

    expect([...sw.store.keys()].sort()).toEqual(["moistello-static-rel2", "workbox-precache-other-app"])
  })

  it("does not serve a static asset cached by an older release", async () => {
    const sw = loadWorker("https://app.test/sw.js?v=rel2", [])
    const oldBucket = await sw.caches.open("moistello-static-rel1")
    const stale = new Response("old")
    await oldBucket.put(new Request("https://app.test/icon.png"), stale)
    const fresh = new Response("new", { status: 200 })
    // `type` is "default" on a constructed Response, so it is returned but not re-cached.
    const fetchMock = vi.fn(async () => fresh)
    const ctx = loadWorkerWithFetch(sw, fetchMock)

    let served: Promise<Response> | undefined
    ctx.listeners.fetch({
      waitUntil: () => {},
      request: new Request("https://app.test/icon.png"),
      respondWith: (r) => (served = r as Promise<Response>),
    })

    expect(await served).toBe(fresh)
    expect(fetchMock).toHaveBeenCalled()
  })

  it("falls back to a 503 when offline and nothing is cached", async () => {
    const sw = loadWorker("https://app.test/sw.js?v=rel2", [])
    const ctx = loadWorkerWithFetch(sw, vi.fn(async () => Promise.reject(new Error("offline"))))
    let served: Promise<Response> | undefined
    ctx.listeners.fetch({
      waitUntil: () => {},
      request: new Request("https://app.test/circles"),
      respondWith: (r) => (served = r as Promise<Response>),
    })
    const res = await served!
    expect(res.status).toBe(503)
  })
})

/** Re-run the script against the same cache store with a custom fetch. */
function loadWorkerWithFetch(base: ReturnType<typeof loadWorker>, fetchImpl: (...a: unknown[]) => Promise<Response>) {
  const listeners: Record<string, Listener> = {}
  const self = {
    location: { href: "https://app.test/sw.js?v=rel2" },
    addEventListener: (type: string, fn: Listener) => (listeners[type] = fn),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => {}) },
    dispatchEvent: vi.fn(),
  }
  vm.runInNewContext(SW_SOURCE, { self, caches: base.caches, URL, Response, Headers, Request, CustomEvent: class {}, fetch: fetchImpl })
  return { listeners }
}
