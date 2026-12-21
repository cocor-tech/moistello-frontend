# Service-worker cache invalidation policy

This doc covers how `public/sw.js` keeps cached assets from surviving a release (#928).

## Versioned cache names

The worker owns three caches:

| Cache                           | Strategy      | Contents                                  |
| ------------------------------- | ------------- | ----------------------------------------- |
| `moistello-static-<version>`    | cache-first   | `.js/.css/fonts/images`, `/`, `/offline`  |
| `moistello-dynamic-<version>`   | network-first | pages and other same-origin GETs          |
| `moistello-api-<version>`       | network-first | `/api/*` responses (offline fallback)     |

`<version>` is the release id. `next.config.mjs` computes it at build time as
`SW_VERSION`, taking the first value that is set:

1. `NEXT_PUBLIC_SW_VERSION`, an explicit override
2. `VERCEL_GIT_COMMIT_SHA`
3. `GITHUB_SHA`
4. a per-build timestamp

It is truncated to 12 characters and exposed to the client as
`process.env.NEXT_PUBLIC_SW_VERSION`.

## How a release invalidates caches

1. `PwaRegister` (`src/components/pwa-register.tsx`) registers the worker at
   `/sw.js?v=<version>` with `updateViaCache: "none"`.
2. A new deploy changes `<version>`, which changes the script URL. The browser
   treats that as a new worker and installs it. Without the version in the URL,
   a byte-identical `sw.js` would never re-install.
3. `install` precaches into the new `moistello-static-<version>` and calls
   `skipWaiting()`.
4. `activate` deletes every cache that is obsolete, then calls
   `clients.claim()`. A cache is obsolete when it is either:
   - prefixed `moistello-` but not one of the current release's three caches, or
   - one of the legacy unversioned names (`static-v1`, `dynamic-v1`, `api-v1`).

   Caches without the `moistello-` prefix belong to other code on the origin
   and are **never** deleted.
5. Cache-first lookups read only the current release's static cache. A stale
   asset from an older release can't be served, even in the short window
   before cleanup finishes.

## HTTP caching of the worker script

`/sw.js` is served with `Cache-Control: no-cache, no-store, must-revalidate`
(see `headers()` in `next.config.mjs`). This stops a CDN or browser HTTP cache
from pinning users to an old worker. `PwaRegister` also calls
`registration.update()` every 60 seconds, so long-lived tabs pick up a release.

## Checklist when changing the worker

- Don't hard-code a cache version. Always derive it from `CACHE_VERSION`.
- New caches must use the `moistello-` prefix so `activate` cleans them up.
- If you rename the prefix, add the old pattern to `isObsoleteCache` so
  existing installs get cleaned up.
- Run `npx vitest run src/lib/pwa`. Those tests run the real `sw.js` against a
  fake Cache Storage.
