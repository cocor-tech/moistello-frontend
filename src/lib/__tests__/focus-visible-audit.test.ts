import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

/**
 * Regression guard for #926: an element that removes the browser outline must
 * provide its own visible focus state (ring/border/shadow), otherwise keyboard
 * users lose track of focus. The global :focus-visible fallback in
 * globals.css cannot help once a utility explicitly removes the outline.
 */

const SRC = path.resolve(__dirname, "../..")
const SUPPRESSES = /(?:^|[\s"'`])(?:focus:|focus-visible:)?outline-(?:none|hidden|0)(?=[\s"'`]|$)/
const REPLACEMENT = /focus(?:-visible|-within)?:(?:ring|border|shadow|outline-(?!none|hidden|0)|bg)|\bring-\d/

// Elements that suppress the outline on purpose, with the reason.
const ALLOWED: Record<string, string> = {
  // Programmatic focus target (tabIndex=-1 heading), not an interactive control.
  "components/shared/error-summary.tsx": "heading focus target",
  // Underline input: focus is shown via border-b-foreground + glow in JS state.
  "components/ui/input.tsx": "focus shown via isFocused border",
  // Menu container; individual items carry their own focus styling.
  "components/ui/dropdown.tsx": "container only",
  // Roving-tabindex row: focus is shown by the isFocused ring/border classes.
  "app/(dashboard)/circles/[id]/members/components/member-row-item.tsx": "roving focus ring",
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : walk(full)
    return /\.tsx$/.test(name) && !/\.(test|stories)\.tsx$/.test(name) ? [full] : []
  })
}

describe("focus-visible audit", () => {
  it("never removes the outline without a visible replacement", () => {
    const offenders: string[] = []
    for (const file of walk(SRC)) {
      const rel = path.relative(SRC, file).split(path.sep).join("/")
      if (ALLOWED[rel]) continue
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (SUPPRESSES.test(line) && !REPLACEMENT.test(line)) {
            offenders.push(`${rel}:${i + 1}`)
          }
        })
    }
    expect(offenders).toEqual([])
  })

  it("defines a global :focus-visible fallback", () => {
    const css = readFileSync(path.join(SRC, "app/globals.css"), "utf8")
    const rule = css.match(/:where\(([^{]*)\):focus-visible\s*\{([^}]*)\}/)
    expect(rule).not.toBeNull()
    for (const selector of ["a[href]", "button", "input", "select", "textarea"]) {
      expect(rule![1]).toContain(selector)
    }
    expect(rule![2]).toMatch(/outline:\s*2px solid/)
  })
})
