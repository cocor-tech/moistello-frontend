# Bundle Size Budget

To prevent regressions in bundle size, the CI pipeline automatically runs `node tools/check-bundle-size.js` after building the application (`npm run build`).

## Configuration

Budgets are defined in `tools/route-budgets.json`:

```json
{
  "defaultRouteBudget": 400000,
  "totalBudget": 1200000,
  "routes": {}
}
```

## How to Update the Budget

Updates to the budget should be deliberate and discussed in pull requests:
1. Run `npm run build` locally.
2. Run `node tools/check-bundle-size.js` to inspect current route sizes and totals.
3. Update `tools/route-budgets.json` with the new allowed thresholds if the growth is justified.
