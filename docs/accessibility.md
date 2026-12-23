# Accessibility Testing

Automated accessibility testing ensures compliance with WCAG 2.1 AA guidelines across core user flows and pages.

We use `@axe-core/playwright` to run automated accessibility (a11y) checks on key pages (such as dashboard and circles) in CI.

## Running Locally

1. Start the development server or production build:
   ```bash
   npm run dev
   ```
   *(or `npm run build && npm run start`)*

2. Run the Playwright accessibility test suite:
   ```bash
   npx playwright test tests/a11y/dashboard-circles.spec.ts
   ```

3. To run in headed mode or view the Playwright UI:
   ```bash
   npx playwright test tests/a11y/dashboard-circles.spec.ts --ui
   ```
