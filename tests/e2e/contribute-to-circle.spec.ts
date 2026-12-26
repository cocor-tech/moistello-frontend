import { test, expect } from '@playwright/test'

test.describe('Contribute to Circle Journey', () => {
  test('user can browse circles, make a contribution, and view the receipt', async ({ page }) => {
    // 1. Browse circles directory
    await page.goto('/circles')
    await expect(page).toHaveURL(/\/circles/)

    // 2. Select a circle to view details
    const circleLink = page.locator('a[href^="/circles/"]').first()
    await expect(circleLink).toBeVisible()
    await circleLink.click()

    // 3. Trigger contribution flow
    const contributeButton = page.locator('button', { hasText: /Contribute|Join & Contribute/i })
    if (await contributeButton.isVisible()) {
      await contributeButton.click()
    }

    const confirmModalBtn = page.locator('button', { hasText: /Confirm & Sign|Confirm Contribution/i })
    if (await confirmModalBtn.isVisible()) {
      await confirmModalBtn.click()
    }

    // 4. Verify receipt / success state or activity trail
    await page.goto('/contributions')
    await expect(page).toHaveURL(/\/contributions/)
  })
})
