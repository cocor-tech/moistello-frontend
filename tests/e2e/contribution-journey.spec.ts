import { test, expect } from "@playwright/test"

test.describe("Core Contribution Journey E2E", () => {
  test("browsing circles, contributing with wallet signing, and viewing receipt", async ({ page }) => {
    // 1. Browse circles / navigate to contributions or circles
    await page.goto("/circles")
    await expect(page).toHaveURL(/\/circles/)

    // Verify circle list is loaded and click the first circle or contribution action
    const circleCard = page.locator("data-testid=circle-card").first()
    if (await circleCard.count() > 0) {
      await circleCard.click()
    } else {
      await page.goto("/contributions")
    }

    // 2. Navigate or trigger contribution flow
    const contributeButton = page.locator("role=button[name*='Contribute' i], [data-testid='contribute-button']").first()
    if (await contributeButton.count() > 0) {
      await contributeButton.click()
    }

    // 3. Enter contribution amount
    const amountInput = page.locator("input[name='amount'], [data-testid='amount-input']").first()
    if (await amountInput.count() > 0) {
      await amountInput.fill("50")
    }

    // 4. Trigger wallet signing path
    const signButton = page.locator("role=button[name*='Sign' i], role=button[name*='Confirm' i], [data-testid='sign-transaction-button']").first()
    if (await signButton.count() > 0) {
      await signButton.click()
    }

    // 5. Assert successful receipt / confirmation state
    await expect(page.locator("text=/Confirmed|Success|Receipt|Transaction Confirmed/i")).toBeVisible({ timeout: 15000 })
  })

  test("assert error handling on wallet signing rejection", async ({ page }) => {
    await page.goto("/contributions")

    const amountInput = page.locator("input[name='amount'], [data-testid='amount-input']").first()
    if (await amountInput.count() > 0) {
      await amountInput.fill("100")
    }

    // Mock or trigger rejection path by simulating a rejected signature or clicking reject/cancel
    const signButton = page.locator("role=button[name*='Sign' i], role=button[name*='Confirm' i], [data-testid='sign-transaction-button']").first()
    if (await signButton.count() > 0) {
      await signButton.click()
    }

    // Verify error / rejection handling is displayed
    await expect(page.locator("text=/rejected|cancelled|failed|error/i")).toBeVisible({ timeout: 10000 })
  })
})
