---
title: Reputation (MoiScore)
order: 4
---

# MoiScore — Platform Reputation

MoiScore is your portable reputation on Moistello. It's a 0-1000 score that tracks your reliability across all savings circles. The score is computed server-side from on-chain contribution data.

## Score Components

MoiScore is calculated from four factors:

| Factor | Weight | Description |
|---|---|---|
| **Streaks** | 35% | Consecutive on-time contributions. Longer streaks = higher score |
| **Completions** | 30% | Number of circles successfully completed |
| **Volume** | 20% | Total USDC contributed across all circles |
| **Recency** | 15% | How recent your last contribution was. Older activity decays |

## Score Tiers

Each tier's upper bound is inclusive: a score of exactly 200 is still Bronze, and 201 is Silver. The tier card on your Reputation page uses these same boundaries (`src/lib/reputation/tiers.ts`).

| Score | Tier | Circle size you can create | Max contribution | Collateral | Extra |
|---|---|---|---|---|---|
| 0–200 | **Bronze** | up to 5 members | 100 USDC | 10% | — |
| 201–400 | **Silver** | up to 10 members | 500 USDC | 5% | — |
| 401–600 | **Gold** | up to 20 members | 2,000 USDC | 3% | Access to auction payouts |
| 601–800 | **Platinum** | up to 50 members | 10,000 USDC | 1% | Vote payout priority |
| 801–1000 | **Diamond** | up to 100 members | 50,000 USDC | 0% | Governance proposal rights, early feature access |

## How to Improve Your Score

1. **Never miss a payment** — Streaks are the heaviest factor
2. **Complete circles** — Each completed circle boosts your score
3. **Participate regularly** — Recency matters. Don't go inactive
4. **Contribute more** — Volume contributes to your score
5. **Be a good member** — Negative behavior (disputes, defaults) hurts your score

## Score Transparency

MoiScore is computed server-side using blockchain data and is visible on your public profile. This creates a trust network across the entire ecosystem.

## Future: Cross-Platform Reputation

Future integrations will allow your MoiScore to be recognized by other Stellar applications, creating a universal reputation system for the Stellar ecosystem.
