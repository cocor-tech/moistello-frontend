import { describe, it, expect } from "vitest"
import { redactAddress, redactPayload, sanitizeLogArgs } from "../redact"

describe("Wallet Redaction Utilities", () => {
  it("redacts standard stellar addresses", () => {
    const addr = "GAX23V3WWDPPR5WRER3KTEUTDLSCGZYMSJY5FDRRKKCIQ4JADF5T27RC"
    const redacted = redactAddress(addr)
    expect(redacted).toBe("GAX2...T27RC")
    expect(redacted).not.toContain("DPPR5WRER3KTEUTDLSCGZYMSJY5FDRRKKCIQ4JAD")
  })

  it("handles empty or invalid addresses gracefully", () => {
    expect(redactAddress(null)).toBe("[REDACTED]")
    expect(redactAddress(undefined)).toBe("[REDACTED]")
    expect(redactAddress("short")).toBe("[REDACTED]")
  })

  it("redacts object properties containing sensitive terms", () => {
    const obj = {
      action: "transfer",
      sourceAccount: "GAX23V3WWDPPR5WRER3KTEUTDLSCGZYMSJY5FDRRKKCIQ4JADF5T27RC",
      amount: 100,
      secretKey: "SABC1234567890",
    }

    const redacted = redactPayload(obj) as Record<string, unknown>
    expect(redacted.action).toBe("transfer")
    expect(redacted.amount).toBe(100)
    expect(redacted.sourceAccount).toBe("GAX2...T27RC")
    expect(redacted.secretKey).toBe("[REDACTED]")
  })

  it("truncates large XDR payload strings", () => {
    const xdr = "AAAAAgAAAAAhUvjRm3kdJEUyQuFfLqtst8/6e2pe0wCXlg4GmIHbEgAAAGQAAAAAAAAAAgAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAQAAAABNHcUoim9lDPlSmBllMAePWBVx4+hw8tGm72U531b3PAAAAAAAAAAABfXhAAAAAAAAAAAA"
    const redacted = redactPayload(xdr)
    expect(redacted).toBe("AAAAAgAA...[TRUNCATED XDR]")
  })

  it("sanitizes complex logger arguments with nested keys and addresses", () => {
    const sanitized = sanitizeLogArgs(["Connecting wallet", { address: "GAX23V3WWDPPR5WRER3KTEUTDLSCGZYMSJY5FDRRKKCIQ4JADF5T27RC", secret: "secret123" }])
    expect(sanitized[0]).toBe("Connecting wallet")
    expect((sanitized[1] as Record<string, unknown>).address).toBe("GAX2...T27RC")
    expect((sanitized[1] as Record<string, unknown>).secret).toBe("[REDACTED]")
  })

  it("sanitizes an array of log arguments", () => {
    const args = ["User attempted transfer", { address: "GAX23V3WWDPPR5WRER3KTEUTDLSCGZYMSJY5FDRRKKCIQ4JADF5T27RC" }]
    const sanitized = sanitizeLogArgs(args)
    expect(sanitized[0]).toBe("User attempted transfer")
    expect((sanitized[1] as Record<string, unknown>).address).toBe("GAX2...T27RC")
  })
})
