/**
 * Regression coverage for docs/translation-key-ownership.md (#1025).
 *
 * The doc is the single i18n checklist contributors follow, so these tests
 * bind it to the repository it describes: every file and command it names
 * must exist, and every key in the hand-maintained dictionaries must follow
 * the naming convention it documents. Parity between en/fr and the
 * generated copies is covered separately in parity.test.ts.
 */

import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import en from "@/lib/locale/en.json"
import fr from "@/lib/locale/fr.json"

const docPath = path.join(process.cwd(), "docs", "translation-key-ownership.md")
const doc = fs.readFileSync(docPath, "utf-8")

/** Dotted, feature-scoped, camelCase segments, at least two of them. */
const KEY_PATTERN = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/

function isValidKey(key: string): boolean {
  return KEY_PATTERN.test(key)
}

/** Paths the checklist tells contributors to edit, regenerate, or run. */
const DOCUMENTED_PATHS = [
  "src/lib/locale/en.json",
  "src/lib/locale/fr.json",
  "src/lib/locale/en-seed.ts",
  "public/locale/en.json",
  "public/locale/fr.json",
  "public/locales/en/common.json",
  "public/locales/fr/common.json",
  "scripts/split-locales.js",
  "scripts/check-i18n-keys.mjs",
  "scripts/i18n-baseline.json",
  "src/lib/locale/__tests__/parity.test.ts",
  "src/lib/locale/__tests__/translation-key-ownership.test.ts",
]

describe("translation key ownership doc", () => {
  it("names every file the checklist depends on, and each one exists", () => {
    for (const documentedPath of DOCUMENTED_PATHS) {
      expect(doc, `doc should mention ${documentedPath}`).toContain(documentedPath)
      expect(
        fs.existsSync(path.join(process.cwd(), documentedPath)),
        `${documentedPath} named in the doc should exist`,
      ).toBe(true)
    }
  })

  it("documents the commands contributors are told to run", () => {
    expect(doc).toContain("node scripts/split-locales.js")
    expect(doc).toContain("npm run audit:i18n")
  })

  it("has one checklist with author and reviewer responsibilities", () => {
    expect(doc).toContain("## The checklist")
    expect(doc).toContain("Author, in the same PR as the UI change:")
    expect(doc).toContain("Reviewer, before approving:")
    // The baseline must be documented as a record of old gaps, not a way
    // to make CI pass for a new untranslated key.
    expect(doc).toContain("The baseline is not a shortcut")
  })

  it("fails the existence check for a path that is not in the repo", () => {
    // Negative control: the binding above must be able to say no, or it
    // would keep passing after a documented file is moved or deleted.
    // Use an impossible sentinel name, not a real locale code: adding a
    // hand-maintained de.json later must not break this control.
    expect(fs.existsSync(path.join(process.cwd(), "src/lib/locale/__not_a_locale__.json"))).toBe(false)
    expect(doc).not.toContain("src/lib/locale/__not_a_locale__.json")
  })
})

describe("translation key naming convention", () => {
  it("every key in the en and fr source dictionaries follows it", () => {
    for (const dict of [en, fr] as Record<string, string>[]) {
      const invalid = Object.keys(dict).filter((key) => !isValidKey(key))
      expect(invalid).toEqual([])
    }
  })

  it("accepts feature-scoped camelCase keys", () => {
    for (const key of ["wallet.withdraw.title", "auth.login.signInButton", "nav.home"]) {
      expect(isValidKey(key), key).toBe(true)
    }
  })

  it("rejects keys that break the convention", () => {
    const invalid = [
      "wallet", // single segment, no feature scope
      "Wallet.title", // segment must start lowercase
      "wallet..title", // empty segment
      "wallet.", // trailing dot
      ".wallet.title", // leading dot
      "wallet-withdraw.title", // hyphen
      "wallet_withdraw.title", // underscore
      "wallet withdraw.title", // space
      "", // empty
    ]
    for (const key of invalid) {
      expect(isValidKey(key), JSON.stringify(key)).toBe(false)
    }
  })
})
