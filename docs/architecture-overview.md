# Architecture Overview & Contributor Guide

Welcome to the Moistello frontend codebase! This guide provides a map of the repository to help you navigate, understand data flow, and know where to add new pages and components.

## Directory Layout and Responsibilities

The codebase is structured around Next.js 14 App Router conventions, domain stores, wallet adapters, and reusable utility modules:

- `src/app/`: Next.js App Router pages and API route handlers.
  - `(dashboard)/`: Authenticated dashboard layout containing circles, wallet, settings, profile, governance, and contributions.
  - `(auth)/`: Authentication pages (login, registration, passkey setup, verification callback).
  - `api/`: Backend API endpoints for authentication, upload, docs, metrics, and wallet support.
- `src/components/`: Reusable UI and domain components.
  - `ui/`: Core design system atoms (buttons, inputs, badges, modals, dialogs).
  - `shared/`: Shared layout/state components (empty states, copy buttons, confirmation dialogs).
  - `dashboard/`, `wallet/`, `circles/`, `auth/`: Domain-specific component modules.
- `src/stores/`: Zustand state management stores (multi-wallet store, auth store, auth flow store, UI store).
- `src/lib/`: Core libraries and utilities.
  - `wallet/`: Wallet adapters (Freighter, Albedo, Ledger, WalletConnect v2), session manager, and relay monitor.
  - `soroban/`: Soroban RPC client and smart contract interaction helpers.
  - `stellar/`: Stellar base operations, address validators, and network helpers.
  - `crypto/`, `security/`, `seo/`, `validation/`, `verification/`: Supporting domain modules.
- `src/hooks/`: Custom React hooks for multi-wallet sessions, windowed lists, online status, and environment detection.
- `src/types/`: Global TypeScript type definitions.

---

## Data Flow from API to UI

1. **Server / Client Fetching**:
   - Server components fetch initial data directly via repository utility loaders or secure API calls.
   - Client components interact with backend API routes (`/api/...`) using `fetch` with same-origin credentials or call Zustand stores (`useAuthFlowStore`, `useMultiWalletStore`).
2. **State & Store Layer**:
   - Zustand stores manage global application state (wallet connection status, active wallet, authentication tokens, UI preferences).
   - Local component state handles UI interactions, search filters, and form validation (using React Hook Form & Zod).
3. **Blockchain Interaction**:
   - Wallet adapters (`src/lib/wallet/adapters/`) handle message and transaction signing using the active wallet.
   - Soroban RPC clients submit transactions and poll confirmation statuses (e.g. `useTransferPoll`).

---

## Where to Add New Pages and Components

When contributing new features, adhere to the **Component Decomposition Convention** and **Styling Rule** outlined in `AGENTS.md`:

- **Adding a New Page**:
  - Place your page under `src/app/(dashboard)/your-feature/page.tsx` (or appropriate route group).
  - Keep `page.tsx` under 300 lines focusing solely on layout shell, server data fetching, and composition.
  - Create a `components/` subdirectory for UI presentation sub-components (<150 lines each).
  - Create a `hooks/` subdirectory for custom data fetching and state hooks (<100 lines each).
  - Create a `utils/` subdirectory for pure business logic and helpers (<80 lines each).
- **Styling Requirements**:
  - Avoid forbidden tokens (`glass`, `rounded-2xl`, etc.).
  - Pick at least 3 unique styling fingerprint elements per page (e.g. border accents, full-bleed sections, decorative pseudo-elements, large typography, pill/tag layouts) as specified in `AGENTS.md`.
