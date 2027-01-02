# Translation key ownership and review process

This is the single checklist for adding, renaming, or removing a UI string.
Runtime loading and the fallback chain are documented separately in
`docs/i18n-locale-fallback.md`
([i18n-locale-fallback.md](./i18n-locale-fallback.md)); this page covers who
owns a key, how it is named and extracted, and what review must confirm
before it merges.

## Who owns what

| Role | Owns |
| --- | --- |
| Author of the UI change | The key, its English text, its French text, and syncing the generated copies — in the same PR as the UI change, not a follow-up. |
| Reviewer | Checking the checklist below. A PR that adds a user-visible string without the locale rows of the checklist is not ready to approve. |
| Maintainer | Deciding when a new locale becomes hand-maintained, and approving any change to `scripts/i18n-baseline.json`. |

Only `en` and `fr` are hand-maintained source dictionaries
(`src/lib/locale/en.json` and `src/lib/locale/fr.json`). The other locale
codes offered under `public/locale/` are pre-filled incomplete copies: they
currently hold far fewer keys than `en`, and a key they lack (and that is
not in `EN_SEED`) renders as the raw key string. Do not claim a new string
is "translated into all supported languages" — the honest claim is
"`en`/`fr` parity plus generated copies synced", unless the long-tail files
were actually updated too.

## Source files vs generated files

Hand-edit only the source dictionaries:

- `src/lib/locale/en.json` — source of truth for the key set.
- `src/lib/locale/fr.json` — must carry exactly the same keys.

Never hand-edit the generated copies; regenerate them instead:

- `public/locale/en.json` and `public/locale/fr.json` — fetched at runtime
  on a client-side language switch.
- `public/locales/en/common.json` and `public/locales/fr/common.json`.

Regenerate all four with:

```sh
node scripts/split-locales.js
```

If the generated copies drift from the source dictionaries, the parity test
(`src/lib/locale/__tests__/parity.test.ts`) fails — that failure means
"run the sync script", not "edit the copies by hand".

## Key naming

- Dotted, feature-scoped, camelCase segments:
  `wallet.withdraw.title`, `auth.login.signInButton`.
- At least two segments: a feature prefix plus the string's role. A bare
  single word (`wallet`) is not a key.
- Segments start with a lowercase letter and contain only letters and
  digits. No spaces, hyphens, underscores, empty segments (`wallet..title`),
  or trailing dots (`wallet.`).
- Reuse an existing feature prefix (`nav`, `dash`, `savings`, …) before
  inventing a new one, and check the prefix list in `en.json` first so the
  same surface does not grow two prefixes.
- Name the role, not the current English wording: `account.deleteHint`
  survives a copy edit, `account.tapHereToDelete` does not.
- Placeholders such as `{count}` must be identical — same names, same
  count — in every locale. The parity test compares placeholder sets
  between `en` and `fr`.

Every key currently in `en.json`/`fr.json` follows this convention, and
`src/lib/locale/__tests__/translation-key-ownership.test.ts` fails if a new
key breaks it.

## Extraction: how keys are found

There is no extraction step that writes keys for you. Keys are written by
hand into the source dictionaries and referenced from code as string
literals:

```tsx
const { t } = useTranslate()
return <h1>{t("wallet.withdraw.title")}</h1>
```

`npm run audit:i18n` (`scripts/check-i18n-keys.mjs`, run in CI) scans the
source for literal `t("…")` / `translate("…")` calls and fails when a
referenced key is missing from `en.json` and not listed in
`scripts/i18n-baseline.json`. Two consequences:

- **Use literal keys.** A dynamically built key
  (`` t(`dash.${section}`) ``) is invisible to the audit, so a missing
  dictionary entry ships silently and renders as the raw key. If a key
  must be chosen at runtime, pick from a literal list so every candidate
  appears verbatim in the source.
- **The baseline is not a shortcut.** `scripts/i18n-baseline.json` records
  known pre-existing gaps. Adding a new key there to make CI pass hides an
  untranslated string; new keys go in the dictionaries. Baseline changes
  need maintainer approval (see ownership above).

## The checklist

Author, in the same PR as the UI change:

- [ ] Key follows the naming rules above and reuses an existing prefix
      where one fits.
- [ ] Key added to `src/lib/locale/en.json` with its English text.
- [ ] Same key added to `src/lib/locale/fr.json` with its French text —
      a real translation, not the English text copied over.
- [ ] Placeholders (`{count}`, …) identical in `en` and `fr`.
- [ ] Code references the key as a literal `t("…")` call.
- [ ] Generated copies regenerated with `node scripts/split-locales.js`
      and the resulting diff included in the PR.
- [ ] `npm run audit:i18n` passes without touching
      `scripts/i18n-baseline.json`.
- [ ] Locale tests pass:
      `npx vitest run src/lib/locale/__tests__/parity.test.ts src/lib/locale/__tests__/translation-key-ownership.test.ts`
- [ ] `EN_SEED` (`src/lib/locale/en-seed.ts`) untouched, unless the string
      must render before the dictionary loads — the seed is deliberately
      capped at a small set of first-paint keys.

Reviewer, before approving:

- [ ] Every new user-visible string in the diff has a matching key in both
      `en.json` and `fr.json` (no hard-coded copy, no `en`-only key).
- [ ] The French value is a translation, and placeholders match.
- [ ] The generated copies changed exactly as `split-locales.js` would
      change them — no hand-edits under `public/locale/` or
      `public/locales/`.
- [ ] No new entry in `scripts/i18n-baseline.json`, and no dynamically
      built translation key.
- [ ] Renames/removals: the old key is gone from both dictionaries and the
      generated copies, and no code still references it (the audit catches
      references to a removed key).

## What fails where

| Mistake | Caught by |
| --- | --- |
| Code references a key missing from `en.json` | `npm run audit:i18n` in CI |
| Key in `en` but missing/empty in `fr`, or placeholder mismatch | `parity.test.ts` |
| Generated copies not synced after a dictionary edit | `parity.test.ts` |
| Key breaks the naming convention, or this page names a file/command that no longer exists | `translation-key-ownership.test.ts` |
| Dynamically built key, hard-coded string, English text pasted into `fr.json` | Nothing automated — this is the reviewer's row of the checklist |
