# Dashboard route ownership map

Inventory of every route under `src/app/(dashboard)` (51 routes), so on-call can trace a failing route to its owner area, auth guard, and primary data hooks.

## Auth guards (two layers)

1. **Client layout (all dashboard routes):** `src/app/(dashboard)/client-layout.tsx` calls `useRequireAuth()` and renders nothing until authenticated. Every route below sits behind it.
2. **Middleware (subset):** `src/middleware.ts` `PROTECTED_PATHS` additionally gates `/circles`, `/communities`, `/wallet`, `/settings`, `/profile`, `/notifications`, `/contributions`, `/payouts` at the edge. Routes marked "client layout only" (e.g. `/governance`, `/people`, `/referrals`, `/reputation`, `/savings`) rely on layer 1 alone — worth knowing when debugging an auth redirect that only happens after hydration.

## Routes

| Route | Owner area | Auth guard | Primary data hooks (page level) |
|---|---|---|---|
| `/circles/[id]/activity` | circles | middleware + client | `useCircle`, `useCircleMembers`, `useCircleRounds` |
| `/circles/[id]/analytics` | circles | middleware + client | `useCircle`, `useCircleMembers`, `useCircleRounds` |
| `/circles/[id]/comments` | circles | middleware + client | `useCircle` |
| `/circles/[id]/export` | circles | middleware + client | `useCircle`, `useCircleMembers`, `useCirclePayouts`, `useCircleRounds`, `useContributions` |
| `/circles/[id]/members` | circles | middleware + client | `useAuth`, `useCircle`, `useCircleMembers`, `useCircleRounds`, `useMemberDirectory` |
| `/circles/[id]` | circles | middleware + client | `useAuth`, `useCircle`, `useCircleMembers`, `useCirclePayouts`, `useContribute`, `useInviteGeneration`, `useJoinCircle`, `useStartCircle`, `useSubmitGuard`, `useUIStore` |
| `/circles/[id]/print` | circles | middleware + client | `useCircle`, `useCircleMembers`, `useCircleRounds` |
| `/circles/[id]/rounds` | circles | middleware + client | `useCircle`, `useCircleMembers`, `useCircleRounds` |
| `/circles/[id]/schedule` | circles | middleware + client | `useCircle`, `useCircleRounds` |
| `/circles/[id]/settings` | circles | middleware + client | `useAuth`, `useCircle`, `useQueryClient`, `useUIStore` |
| `/circles/compare` | circles | middleware + client | `useCircle`, `useCircleRounds` |
| `/circles/create` | circles | middleware + client | — (child components / static) |
| `/circles/organizing` | circles | middleware + client | `useAuth`, `useCircles` |
| `/circles` | circles | middleware + client | `useCircles` |
| `/circles/saved` | circles | middleware + client | `useCircle` |
| `/communities/[id]/circles/create` | communities | middleware + client | — (child components / static) |
| `/communities/[id]/circles` | communities | middleware + client | — (child components / static) |
| `/communities/[id]` | communities | middleware + client | `useAuth`, `useCommunity`, `useCommunityActivity`, `useCommunityAnnouncements`, `useCommunityCircles`, `useCommunityMembers`, `useCommunityMembership`, `useCommunityMutation`, `useUIStore` |
| `/communities/create` | communities | middleware + client | `useUIStore` |
| `/communities` | communities | middleware + client | — (child components / static) |
| `/contributions` | contributions | middleware + client | — (child components / static) |
| `/governance/[id]` | governance | client layout only | `useGovernanceProposal`, `useGovernanceVotes`, `useUIStore`, `useVoteOnProposal` |
| `/governance/create` | governance | client layout only | `useCreateProposal`, `useSubmitGuard` |
| `/governance` | governance | client layout only | `useDelegateVotingPower`, `useGovernanceDelegation`, `useGovernanceProposals`, `useMultiWallet`, `useRevokeDelegation`, `useUIStore` |
| `/notifications/archive` | notifications | middleware + client | `useNotifications`, `useUIStore` |
| `/notifications` | notifications | middleware + client | `useNotifications`, `useUIStore`, `useWsState` |
| `/payouts` | payouts | middleware + client | — (child components / static) |
| `/people/[id]` | people | client layout only | — (child components / static) |
| `/people` | people | client layout only | — (child components / static) |
| `/profile` | profile | middleware + client | `useAuth`, `useQuery`, `useUIStore` |
| `/referrals` | referrals | client layout only | — (child components / static) |
| `/reputation` | reputation | client layout only | `useAuth`, `useReputation` |
| `/savings` | savings | client layout only | — (child components / static) |
| `/settings/account` | settings | middleware + client | `useAuth` |
| `/settings/data` | settings | middleware + client | — (child components / static) |
| `/settings/language` | settings | middleware + client | — (child components / static) |
| `/settings/notifications` | settings | middleware + client | `useNotificationPreferencesForm` |
| `/settings` | settings | middleware + client | `useAuth` |
| `/settings/payment` | settings | middleware + client | — (child components / static) |
| `/settings/privacy` | settings | middleware + client | — (child components / static) |
| `/settings/savings` | settings | middleware + client | — (child components / static) |
| `/settings/sessions` | settings | middleware + client | `useAuthStore` |
| `/settings/theme` | settings | middleware + client | `useUIStore` |
| `/wallet/addresses` | wallet | middleware + client | `useUIStore` |
| `/wallet/deposit` | wallet | middleware + client | `useUIStore` |
| `/wallet` | wallet | middleware + client | `useMultiWallet`, `useUIStore` |
| `/wallet/settings` | wallet | middleware + client | `useAuth`, `useUIStore` |
| `/wallet/transactions/[id]` | wallet | middleware + client | `useUIStore` |
| `/wallet/transactions` | wallet | middleware + client | `useQuery` |
| `/wallet/transfer` | wallet | middleware + client | `useSubmitGuard`, `useUIStore` |
| `/wallet/withdraw` | wallet | middleware + client | `useWithdrawWizard` |

## Operator notes

- "Owner area" is the first path segment; start debugging in `src/app/(dashboard)/<area>/`, then the hooks listed (usually in `src/hooks/`).
- Hooks are page-level only: routes marked "child components / static" fetch inside child components or render static content, so trace one level down.
- Adding a dashboard route? Add a row here — `src/lib/dashboard-route-map.test.ts` fails if a `page.tsx` route is missing from this map, or if this map lists a route that no longer exists.
