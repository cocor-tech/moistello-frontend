import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  flushLogs,
  logger,
  redactString,
  resetLogger,
  sanitizeLogContext,
  setLogLevel,
} from "@/lib/logger"

/**
 * Regression coverage for #1051: wallet identifiers and query tokens must
 * never appear in captured logs, including in development (debug) output,
 * free-form message strings, JSON-stringified payloads, nested context,
 * and the browser transport body.
 */
const WALLET = `G${"A".repeat(55)}`
const MUXED = `M${"A".repeat(68)}`
const CONTRACT = `C${"A".repeat(55)}`

beforeEach(() => {
  resetLogger()
  vi.restoreAllMocks()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("structured log redaction (#1051)", () => {
  it("redacts query-string and fragment tokens in message strings", () => {
    const out = redactString(
      "GET /cb?code=oauth_code_123&state=state_123&session_id=sess_123&api-key=key_123#access_token=frag_123",
    )
    for (const secret of [
      "oauth_code_123",
      "state_123",
      "sess_123",
      "key_123",
      "frag_123",
    ]) {
      expect(out).not.toContain(secret)
    }
    expect(out).toContain("[redacted]")
  })

  it("redacts wallet identifiers in URLs and free-form strings", () => {
    const out = redactString(
      `wallet=${WALLET} muxed ${MUXED} contract ${CONTRACT} via /x?wallet=${WALLET}&account_id=acct_123`,
    )
    expect(out).not.toContain(WALLET)
    expect(out).not.toContain(MUXED)
    expect(out).not.toContain(CONTRACT)
    expect(out).not.toContain("acct_123")
  })

  it("redacts sensitive key/value pairs in JSON-stringified payloads", () => {
    const out = redactString(
      JSON.stringify({
        token: "plain_tok_123",
        password: "hunter2secret",
        accountId: "acct_123",
        note: "keep-me",
      }),
    )
    expect(out).not.toContain("plain_tok_123")
    expect(out).not.toContain("hunter2secret")
    expect(out).not.toContain("acct_123")
    expect(out).toContain("keep-me")
  })

  it("redacts cookie headers and URL userinfo credentials", () => {
    expect(redactString("cookie: session=cookie_sess_123; theme=dark")).not.toContain(
      "cookie_sess_123",
    )
    const out = redactString("https://user:pass123@example.com/path")
    expect(out).not.toContain("pass123")
    expect(out).toContain("example.com/path")
  })

  it("redacts wallet/account identifier context keys, nested included", () => {
    const context = sanitizeLogContext({
      accountId: "acct_123",
      publicKey: WALLET,
      owner: WALLET,
      recipient: WALLET,
      nested: { walletAddress: WALLET, items: [{ token: "nested_tok" }] },
      operation: "fetch",
    })
    const serialized = JSON.stringify(context)
    expect(serialized).not.toContain("acct_123")
    expect(serialized).not.toContain(WALLET)
    expect(serialized).not.toContain("nested_tok")
    expect(context).toMatchObject({ operation: "fetch" })
  })

  it("never emits sensitive values in captured browser logs at debug level", () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 202 }))
    vi.stubGlobal("fetch", fetchMock)
    setLogLevel("debug")

    logger.debug(`opening /wallet?token=debug_tok_123 for ${WALLET}`, {
      accountId: "acct_123",
      detail: `muxed ${MUXED}`,
    })
    flushLogs()

    expect(fetchMock).toHaveBeenCalled()
    const body = fetchMock.mock.calls[0][1]?.body as string
    expect(body).not.toContain("debug_tok_123")
    expect(body).not.toContain(WALLET)
    expect(body).not.toContain(MUXED)
    expect(body).not.toContain("acct_123")
  })

  it("keeps non-sensitive log content intact", () => {
    expect(redactString("fetch circles page 2 in 120ms")).toBe(
      "fetch circles page 2 in 120ms",
    )
    expect(sanitizeLogContext({ operation: "fetch", page: 2 })).toEqual({
      operation: "fetch",
      page: 2,
    })
  })
})
