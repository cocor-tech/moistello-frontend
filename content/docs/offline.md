# Using Moistello Offline

Moistello installs a service worker (`/sw.js`) the first time you open the app. It keeps copies of pages and data you have already loaded, so the app still opens on a weak or dropped connection. **Anything that moves money or changes a circle needs a live connection.**

## At a glance

| You want to… | Offline? | What you'll see |
|---|---|---|
| Open the app | ✅ | The home page is saved when the service worker installs. |
| Re-open a page you've visited | ✅ | The **last copy you loaded**, which may be out of date. |
| Open a page you've never visited | ❌ | The **"No connection"** offline page, with Retry and Home buttons. |
| See circle, contribution or notification data you viewed before | ✅ (stale) | The last response the app received. |
| Contribute, join, create or start a circle | ❌ | The request fails with an error. Nothing is queued or sent later. |
| Sign anything with your wallet | ❌ | Signing needs the network to submit and verify. |
| Connect a wallet | ❌ | The button reads **Offline**, and you see "You're offline — connect when you're back online". |
| Live updates (new contributions, payouts, notifications) | ❌ | The live indicator reads **Offline** ("updates paused"). |

## What is cached

**On first install** the service worker saves three things: the home page (`/`), the site icon, and the offline page (`/offline`).

**As you use the app** it saves more:

- **App code, styles, fonts and images** are saved the first time they load and are served from the device after that (cache-first). New releases use new file names, so updates still come through.
- **Pages** are fetched from the network first. Each successful load replaces the saved copy, and that copy is used only when the network fails.
- **Data reads** (GET requests to the Moistello API and to the app's own `/api/*` routes) also go to the network first. Successful responses are saved and used only when the network fails. If nothing is saved for a request, the app gets an "API unavailable offline" error (HTTP 503).

Only successful responses are saved. Errors, such as a 500 from the server, never replace a good saved copy.

## What is always live

These are never cached and never served from the device:

- **Every write**, meaning any POST, PUT, PATCH or DELETE: contributions and their verification, joining, creating and starting circles, votes, profile changes, and sign-in.
- **Wallet signing and connection.**
- **Real-time updates** over WebSocket.

Writes are **not queued**. If you lose your connection mid-contribution, nothing is retried for you. When you are back online, check the circle page to see whether the contribution was recorded before you try again.

## How to tell if data is stale

Saved responses are **not labelled**. A page served from the device looks the same as a fresh one. Use these signals:

1. **"No connection" page.** You hit a page that was never saved. Press **Retry** once you are back online.
2. **Live indicator.** Where it is shown (for example on Notifications), **Live** means real-time updates are flowing, **Polling** means updates arrive every 30 seconds, and **Offline** means updates are paused and what you see is the last data received.
3. **Wallet controls.** An **Offline** wallet button means your connection is down, so any balances or data on screen were loaded earlier.
4. **When in doubt, refresh while online.** Pages and data always try the network first, so one refresh with a working connection replaces everything saved.

Treat any balance, round status or payout position you see offline as **"as of your last visit"**, not current. Don't contribute based on offline data.

## Privacy on shared devices

Saved pages and data stay in your browser's storage after you sign out. They are cleared only when a new version of the service worker replaces the old caches. On a shared device, clear the site data in your browser settings (*Site settings → Clear data*) when you are done.

## For developers

- Strategy code: `public/sw.js`. Behaviour tests: `src/lib/pwa/__tests__/service-worker.test.ts`.
- Cache names are versioned (`moistello-static-<version>`, `moistello-dynamic-<version>`, `moistello-api-<version>`). Bumping `CACHE_VERSION` deletes older caches when the new worker activates.
- Saved entries have no expiry and no size limit; each one is overwritten by the next successful fetch of the same URL.
- The service worker does not add a header or flag to responses it serves from cache, so the UI cannot yet distinguish them. `OfflineBanner` (`src/components/auth/offline-banner.tsx`) exists but is not mounted globally.
- In React Query, `staleTime` is 60 s, and queries pause while the browser reports offline, so components keep showing the last successful data.

