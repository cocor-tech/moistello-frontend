import { test, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.describe("Accessibility checks (Dashboard & Circles)", () => {
  test("dashboard should have no serious or critical accessibility violations", async ({ page }) => {
    await page.goto("/wallet")
    await page.waitForLoadState("networkidle")

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()

    const seriousViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    )

    expect(seriousViolations).toEqual([])
  })

  test("circles page should have no serious or critical accessibility violations", async ({ page }) => {
    await page.goto("/circles")
    await page.waitForLoadState("networkidle")

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()

    const seriousViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    )

    expect(seriousViolations).toEqual([])
  })
})
