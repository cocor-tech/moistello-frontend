---
title: Circles
order: 3
---

# Savings Circles

A deep dive into how savings circles (ROSCAs) work on Moistello.

## Circle Lifecycle

Every circle goes through these stages:

| Stage | UI Label | Contract State | Description for Users & Funds | Available Actions |
|---|---|---|---|---|
| **Pending** | `Pending` / `Recruiting` | `Pending` | Circle has been created by the organizer and is waiting for members to join. Funds are not locked yet; members can join or leave freely. | • Join Circle<br>• Invite Members<br>• Cancel Circle (Organizer) |
| **Active** | `Active` / `In Progress` | `Active` | All slots are filled and contributions/payouts are underway. Funds are securely locked in the Soroban smart contract escrow per cycle. | • Contribute USDC<br>• Claim Payout<br>• View Round Schedule |
| **Completed** | `Completed` / `Finished` | `Completed` | All scheduled rounds have finished and every member has received their payout. The circle is successfully concluded and archived. | • Export History<br>• View Analytics |
| **Cancelled** | `Cancelled` | `Cancelled` | The circle was cancelled by the organizer before starting. Any deposited funds are fully unlocked and returned. | • View Archive |
| **Disputed** | `Disputed` / `Under Review` | `Disputed` | A dispute or missed contribution rule violation has been raised. Funds are temporarily frozen in contract escrow pending governance review. | • View Dispute Details<br>• Participate in Governance Vote |

## Circle Types

### Public
Open to anyone meeting the minimum MoiScore requirement. Good for discovering new circles.

### Private
Invite-only via link. Members must be explicitly invited. The organizer controls who joins.

## Payout Types

For each mode's step-by-step flow, what you sign, and how to predict your payout round and amount, see [Payout Modes](/docs/payout-modes).

### Random (VRF)
The smart contract uses a verifiable random function to determine the payout order. Every member gets exactly one payout — the order is unpredictable and provably fair.

### Fixed Order
The organizer pre-defines the payout order when creating the circle. Everyone knows their position from day one. Common for seniority-based or need-based circles.

### Auction (Chit Fund)
Each round, members bid a discount amount. The lowest bidder (highest discount) receives the payout at a reduced amount. The discount is distributed among all other members as additional earnings.

Example: $100 pool. Alice bids 5%, Bob bids 8%.
- Bob wins with 8% discount
- Bob receives: $100 - $8 = $92
- $8 is split among other members

## Contribution Rules

- Members must contribute the full amount in USDC each cycle
- Contributions are held in a Soroban smart contract escrow
- Late payments incur a penalty (default 5%)
- After max strikes (default 3), a member is removed
- **Zero platform fees** — the contract calls `apply_fee(pool, 0)`, so the full contribution pool is distributed

## Penalties & Enforcement

| Rule | Default | Configurable |
|---|---|---|
| Late Fee | 5% of contribution | Yes |
| Grace Period | 24 hours | Yes (1-168h) |
| Max Strikes | 3 | Yes (1-10) |

## Smart Contract Security

All circle funds are held in Soroban smart contracts deployed on the Stellar blockchain. Key security features:

- **No single point of failure** — funds are on-chain, not held by Moistello
- **Transparent rules** — anyone can verify the smart contract code
- **Immutable execution** — payouts happen automatically when conditions are met
- **Open source** — available under Apache 2.0 license
