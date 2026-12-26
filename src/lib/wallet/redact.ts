/**
 * Wallet logging redaction utilities.
 * Ensures sensitive data such as stellar addresses, transaction payloads, and secrets
 * are masked before being passed to loggers.
 */

export function redactAddress(address?: string | null): string {
  if (!address || typeof address !== "string") return "[REDACTED]"
  if (address.length <= 8) return "[REDACTED]"
  return `${address.slice(0, 4)}...${address.slice(-4)}`
}

export function redactPayload(payload: unknown): unknown {
  if (!payload) return payload
  if (typeof payload === "string") {
    if (payload.length > 64 && payload.startsWith("AAAA")) {
      return `${payload.slice(0, 8)}...[TRUNCATED XDR]`
    }
    return payload
  }
  if (typeof payload === "object") {
    const copy: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
      const lower = key.toLowerCase()
      if (
        lower.includes("address") ||
        lower.includes("publickey") ||
        lower.includes("secret") ||
        lower.includes("key") ||
        lower.includes("seed") ||
        lower.includes("hash") ||
        lower.includes("signature")
      ) {
        copy[key] = redactAddress(typeof value === "string" ? value : null)
      } else if (typeof value === "object" && value !== null) {
        copy[key] = redactPayload(value)
      } else {
        copy[key] = value
      }
    }
    return copy
  }
  return payload
}

export function sanitizeLogArgs(args: unknown[]): unknown[] {
  return args.map((arg) => redactPayload(arg))
}
