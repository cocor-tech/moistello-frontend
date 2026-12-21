# Multi-Wallet Connection States

How the frontend tracks several connected Stellar wallets, how a user switches between them, and how wallet UI stays SSR-safe.

- Store: `src/stores/multi-wallet-store.ts` (`useMultiWalletStore`)
- Hooks: `src/hooks/use-multi-wallet.ts`
- Persistence: `src/lib/wallet/session-manager.ts` (`WalletSessionManager`)
- SSR helpers: `src/hooks/use-wallet-environment.ts`, `src/hooks/use-online-status.ts`
- Tests: `src/stores/__tests__/multi-wallet-store.transitions.test.ts` (transitions T1–T8 below), `src/stores/__tests__/multi-wallet-store.test.ts` (concurrency, next-active selection), `src/components/wallet/__tests__/wallet-ssr.test.tsx` (SSR and hydration)

## Model

The store keeps **one entry per wallet** (`wallets[walletId]`) and a single `activeWalletId`. Several wallets can be connected at once, but signing (`signMessage`) and the UI address always use the **active** entry.

```ts
status: "connecting" | "connected" | "reconnecting" | "disconnected" | "error"
```

| Status | Meaning | Counted as connected by UI? |
|---|---|---|
| `connecting` | `adapter.connect()` is in flight, so the wallet popup is open. This is the **pending** state. | No (`isConnecting: true`) |
| `connected` | The wallet returned a public key, and the session is persisted. | Yes |
| `reconnecting` | Restored from a saved session; the liveness probe has not answered yet. | Yes (optimistic) |
| `disconnected` | Probe said the wallet is gone, or an error was cleared. The entry is kept. | No |
| `error` | Connect failed (user rejected, offline, adapter error). `entry.error` holds a `WalletError`. | No |
| *(no entry)* | Never connected, or explicitly disconnected. | No |

`useMultiWalletConnection()` turns the **active** entry into what components render:

```ts
isConnected  = status === "connected" || status === "reconnecting"
isConnecting = status === "connecting"
address      = entry.publicKey ?? null
error        = entry.error?.message ?? null
```

`AccountSwitcher` (`src/components/wallet/account-switcher.tsx`) lists only entries whose status is `connected` or `reconnecting`, and renders nothing when there are none.

## Transitions

| # | Trigger | From → To | Side effects |
|---|---|---|---|
| T1 | `connect(id)` succeeds | *(none)* / any → `connecting` → `connected` | `activeWalletId = id` as soon as connecting starts. `connectingWalletId` is set, then cleared. `sessionManager.connect()` persists the session. |
| T2 | `connect(id)` rejects | `connecting` → `error` | The error is stored on the entry and re-thrown to the caller. No session is persisted. |
| T3 | `connect(id)` while `navigator.onLine === false` | *(none)* / any → `error` (`code: "network_offline"`) | The adapter is **not** called. |
| T4 | `clearError(id)` | `error` → `disconnected` | `error` is reset to `null`. |
| T5 | `init()` with saved sessions | *(none)* → `reconnecting` | `activeWalletId` comes from the session manager's active session. Probes run with concurrency 4. |
| T6 | `init()` probe resolves | `reconnecting` → `connected` / `disconnected` | A probe that **throws** also yields `disconnected`, not `error`. |
| T7 | `switchWallet(id)` | no status change | `activeWalletId = id`, and `sessionManager.switchTo(id)` broadcasts `active_switched` to other tabs. |
| T8 | `disconnect(id)` | any → *(entry removed)* | `sessionManager.disconnect(id)`. If `id` was active, the next active wallet is the remaining one with the newest `lastConnected` (ties broken by smallest id), or `null`. |

Guards:

- **Double-click:** calling `connect(id)` while that wallet is already `connecting` returns early (covered in `multi-wallet-store.test.ts`).
- **Re-entrant init:** `init()` is a no-op while `isInitializing` is true.

### Known behaviour worth knowing when testing

1. **A failed connect stays active.** T1 sets `activeWalletId` before the wallet answers. After T2 or T3, `activeWalletId` still points at the failed entry, so `useMultiWalletConnection()` reports `isConnected: false` with that entry's `error`. It does **not** fall back to a previously connected wallet.
2. **`switchWallet` doesn't validate.** It sets `activeWalletId` even if `id` has no entry or isn't connected. Only offer it for entries the switcher lists.
3. **Two different "next active" rules.** After disconnecting the active wallet, the store picks the newest `lastConnected` (T8). `WalletSessionManager.disconnect()` picks `sessions[0]`. The two can disagree until the next reload restores from storage.
4. **Nothing calls `init()` yet.** No app code calls `useMultiWalletStore.getState().init()`. Saved sessions are therefore not loaded into the store on page load, and the `reconnecting` state (T5/T6) is only reached in tests. Whatever mounts the wallet provider should call `init()` once on the client.

## SSR-safe rendering

Wallet state lives only in the browser (localStorage, `BroadcastChannel`, extension APIs). The server cannot know it, so wallet UI must render the **same disconnected markup on the server and during hydration**, then show real state after mount.

| Concern | How it is kept SSR-safe |
|---|---|
| Restored connection, address, errors | `WalletConnect` and `WalletSelector` read `hasMounted` from `useWalletEnvironment()`. They render `isConnected`, `address`, `isConnecting` and `error` as disconnected/`null` until `hasMounted` is `true`. |
| Hardware (WebUSB/WebBLE) and mobile detection | `useWalletEnvironment()` uses `useSyncExternalStore` with `SSR_WALLET_ENVIRONMENT` (all `false`) as the server snapshot. `navigator` is only read in the client snapshot. |
| Online status | `useOnlineStatus()` returns `true` for the server snapshot and during hydration, then reads `navigator.onLine` and `online`/`offline` events. |
| Session storage | `WalletSessionManager`'s constructor returns early when `typeof window === "undefined"`. |
| Store actions | `connect()` checks `typeof navigator !== "undefined"` before the offline guard. `init()` and `scanWallets()` should only be called from effects or event handlers. |

Rules for new wallet UI:

1. Gate anything derived from wallet state behind `useWalletEnvironment().hasMounted` (or render it only inside a client-only boundary).
2. Never read `window`, `navigator` or `localStorage` during render. Use `useSyncExternalStore` with a server snapshot, or an effect.
3. Add the component to `wallet-ssr.test.tsx`. It renders with `renderToString`, hydrates with `hydrateRoot`, and asserts no hydration mismatch while the mocked store reports a restored connection.

## Testing a transition

The transition tests mock the registry and the session manager, then drive the store directly:

```ts
getAdapter.mockReturnValue(adapterThatResolves)
const done = useMultiWalletStore.getState().connect("freighter")
expect(useMultiWalletStore.getState().wallets.freighter.status).toBe("connecting")
await done
expect(useMultiWalletStore.getState().wallets.freighter.status).toBe("connected")
```

To check what a component would render, use `renderHook(() => useMultiWalletConnection())` after `useMultiWalletStore.setState(...)`. Mock `navigator.onLine` with `vi.spyOn(navigator, "onLine", "get")` to exercise T3.
