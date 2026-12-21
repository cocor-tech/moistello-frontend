# Wallet signing and confirmation flow

This document covers how Moistello requests wallet signatures, what the user confirms, and how rejection/failure is handled.

## When signing happens

- **Connect/sign-in**: the wallet adapter connects and returns the account public key. Some wallets also require an approval prompt at connect time.
- **Message signing** (`useMultiWalletStore.signMessage` / adapter `signMessage`): used for auth/verification flows that prove account ownership.
- **Transaction signing** (adapter `signTransaction(xdr, opts)`): used when submitting on-chain actions (e.g. contributions/payout-related contract calls).

Only the **active wallet** is used for signing. `signMessage` reads the current `activeWalletId` and calls that wallet's adapter; after `switchWallet`, the previous wallet is never used.

## Confirmation steps (user-facing)

1. **Initiate action** in the app (connect, sign in, or submit a transaction).
2. **Review in wallet**: the wallet shows the request. The user should verify:
   - **Account**: the active account/address shown in the app matches the wallet account.
   - **Network**: Testnet/Mainnet matches the app network (`NEXT_PUBLIC_STELLAR_NETWORK`). A network mismatch is surfaced as a `network_mismatch` error.
   - **Action details**: message text for message signing; transaction details/XDR for transaction signing.
   - **Fees**: network fees are shown/charged by the Stellar network and wallet; the app does not add hidden signing fees. Users should confirm the fee shown by their wallet before approving.
3. **Approve or reject** in the wallet.
4. **App result**:
   - **Approved**: app receives signature/signed XDR and continues the action; UI shows success/connected state.
   - **Rejected/cancelled**: app receives a wallet error (`user_rejected` or adapter-specific code), shows the error, and keeps no pending approval.

## Rejection and failure handling

- **No stale signer**: switching wallets updates `activeWalletId` and clears stale `connecting`/`error` state on non-active wallets. Signing always targets the active wallet entry.
- **No stale approval/pending state**: connect sets `connecting` only for the in-flight wallet and clears it in `finally`; rejection stores the error on that wallet entry and does not mark it connected. Users can retry or switch wallets.
- **Disconnect**: disconnect removes the wallet session/entry and selects the most-recent remaining connected wallet (deterministic). Disconnected wallets cannot sign.
- **SSR/hydration**: wallet UI renders a disconnected snapshot on server/hydration and only reads browser wallet state after mount (`useWalletEnvironment`), preventing hydration mismatches.

## Developer notes

- Store: `src/stores/multi-wallet-store.ts` (`connect`, `disconnect`, `switchWallet`, `signMessage`, `clearError`).
- UI: `src/components/wallet/wallet-connect.tsx`, `src/components/wallet/wallet-selector.tsx`.
- Session persistence: `src/lib/wallet/session-manager.ts` (local storage + HMAC).
- Tests: `src/stores/__tests__/multi-wallet-store.switching.test.ts`, `src/components/wallet/__tests__/wallet-switching-ui.test.tsx`, `src/components/wallet/__tests__/wallet-ssr.test.tsx`, `src/components/wallet/__tests__/wallet-selector-ssr.test.tsx`.
