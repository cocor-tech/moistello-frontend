import { describe, expect, it } from "vitest"
import { readdirSync, readFileSync, statSync } from "fs"
import path from "path"

const root = process.cwd()
const dashDir = path.join(root, "src/app/(dashboard)")
const docPath = path.join(root, "docs/dashboard-route-ownership-map.md")

function pageRoutes(dir: string, prefix = ""): string[] {
  const routes: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) {
      routes.push(...pageRoutes(full, `${prefix}/${entry}`))
    } else if (entry === "page.tsx") {
      routes.push(prefix || "/")
    }
  }
  return routes
}

function documentedRoutes(doc: string): string[] {
  return [...doc.matchAll(/^\| `(\/[^`]*)` \|/gm)].map((m) => m[1])
}

describe("dashboard route ownership map", () => {
  const doc = readFileSync(docPath, "utf8")
  const actual = pageRoutes(dashDir).sort()
  const documented = documentedRoutes(doc).sort()

  it("documents every dashboard page route (happy path)", () => {
    expect(actual.length).toBeGreaterThan(0)
    expect(documented).toEqual(actual)
  })

  it("names both auth guard layers", () => {
    expect(doc).toContain("useRequireAuth")
    expect(doc).toContain("PROTECTED_PATHS")
    expect(doc).toContain("client layout only")
  })

  it("fails when a route is missing from the map (failure case)", () => {
    const broken = documented.filter((r) => r !== actual[0])
    expect(broken).not.toEqual(actual)
    expect(actual.filter((r) => !broken.includes(r))).toEqual([actual[0]])
  })

  it("fails when the map lists a route that no longer exists (failure case)", () => {
    const stale = [...documented, "/no-such-route"].sort()
    expect(stale).not.toEqual(actual)
  })
})
