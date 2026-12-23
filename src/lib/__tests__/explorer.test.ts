import { describe, it, expect } from "vitest"
import { readdirSync, readFileSync, statSync } from "fs"
import { join } from "path"
import { getExplorerTxUrl, getExplorerAddressUrl } from "../explorer"

describe("explorer utils", () => {
  describe("getExplorerTxUrl", () => {
    it("returns correct URL for testnet by default", () => {
      const hash = "1234567890abcdef"
      expect(getExplorerTxUrl(hash)).toBe(
        "https://stellar.expert/explorer/testnet/tx/1234567890abcdef"
      )
    })

    it("returns correct URL for testnet when explicitly specified", () => {
      const hash = "1234567890abcdef"
      expect(getExplorerTxUrl(hash, "testnet")).toBe(
        "https://stellar.expert/explorer/testnet/tx/1234567890abcdef"
      )
    })

    it("returns correct URL for mainnet", () => {
      const hash = "1234567890abcdef"
      expect(getExplorerTxUrl(hash, "mainnet")).toBe(
        "https://stellar.expert/explorer/public/tx/1234567890abcdef"
      )
    })
  })

  describe("getExplorerAddressUrl", () => {
    it("returns correct URL for testnet by default", () => {
      const address = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      expect(getExplorerAddressUrl(address)).toBe(
        "https://stellar.expert/explorer/testnet/account/GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      )
    })

    it("returns correct URL for testnet when explicitly specified", () => {
      const address = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      expect(getExplorerAddressUrl(address, "testnet")).toBe(
        "https://stellar.expert/explorer/testnet/account/GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      )
    })

    it("returns correct URL for mainnet", () => {
      const address = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      expect(getExplorerAddressUrl(address, "mainnet")).toBe(
        "https://stellar.expert/explorer/public/account/GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
      )
    })
  })

  describe("boundary and failure cases", () => {
    const hash = "1234567890abcdef"
    const address = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"

    it("mainnet links never contain the testnet segment (negative control)", () => {
      expect(getExplorerTxUrl(hash, "mainnet")).not.toContain("/testnet/")
      expect(getExplorerAddressUrl(address, "mainnet")).not.toContain(
        "/testnet/"
      )
    })

    it("testnet links never contain the public segment (negative control)", () => {
      expect(getExplorerTxUrl(hash, "testnet")).not.toContain("/public/")
      expect(getExplorerAddressUrl(address, "testnet")).not.toContain(
        "/public/"
      )
    })

    it("falls back to testnet for an unrecognised network value", () => {
      // Runtime values can bypass the type (e.g. a mis-set env var cast);
      // only the exact string "mainnet" may produce a public-network link.
      const bogus = "PUBLIC" as never
      expect(getExplorerTxUrl(hash, bogus)).toBe(
        "https://stellar.expert/explorer/testnet/tx/1234567890abcdef"
      )
      expect(getExplorerAddressUrl(address, bogus)).toContain(
        "/explorer/testnet/account/"
      )
    })

    it("trims surrounding whitespace from hash and address", () => {
      expect(getExplorerTxUrl(`  ${hash}  `, "mainnet")).toBe(
        "https://stellar.expert/explorer/public/tx/1234567890abcdef"
      )
      expect(getExplorerAddressUrl(`\t${address}\n`, "testnet")).toBe(
        `https://stellar.expert/explorer/testnet/account/${address}`
      )
    })

    it("empty or whitespace-only input yields the bare collection path", () => {
      // Documented contract: helpers do not throw; callers guard emptiness.
      expect(getExplorerTxUrl("", "mainnet")).toBe(
        "https://stellar.expert/explorer/public/tx/"
      )
      expect(getExplorerTxUrl("   ", "testnet")).toBe(
        "https://stellar.expert/explorer/testnet/tx/"
      )
      expect(getExplorerAddressUrl("", "testnet")).toBe(
        "https://stellar.expert/explorer/testnet/account/"
      )
    })

    it("encodes path-breaking characters instead of changing the path", () => {
      expect(getExplorerTxUrl("../account/GABC?x=1#frag", "mainnet")).toBe(
        "https://stellar.expert/explorer/public/tx/..%2Faccount%2FGABC%3Fx%3D1%23frag"
      )
      expect(getExplorerAddressUrl("GABC/def", "testnet")).toBe(
        "https://stellar.expert/explorer/testnet/account/GABC%2Fdef"
      )
    })
  })

  describe("no hardcoded explorer URLs outside the helper", () => {
    it("src contains stellar.expert only in src/lib/explorer.ts", () => {
      const srcRoot = join(process.cwd(), "src")
      const offenders: string[] = []

      const walk = (dir: string) => {
        for (const entry of readdirSync(dir)) {
          const full = join(dir, entry)
          if (statSync(full).isDirectory()) {
            if (entry !== "__tests__") walk(full)
          } else if (/\.(ts|tsx)$/.test(entry)) {
            if (full.endsWith(join("lib", "explorer.ts"))) continue
            if (readFileSync(full, "utf8").includes("stellar.expert")) {
              offenders.push(full.slice(srcRoot.length + 1))
            }
          }
        }
      }
      walk(srcRoot)

      // Every explorer link must go through getExplorerTxUrl /
      // getExplorerAddressUrl with the configured network, so a hardcoded
      // testnet/public URL in a component fails here instead of shipping.
      expect(offenders).toEqual([])
    })
  })
})
