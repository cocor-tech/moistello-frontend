---
title: Payout Modes
order: 3
---

# Payout Modes: What Happens and What You Sign

Step 3 of the **Create Circle** wizard ("Payout") asks the organizer to pick one of four payout modes: **Random**, **Fixed Order**, **Auction** or **Vote**. The default is Random. The Review step shows the chosen mode as **Payout Type** before you click **Create Circle**.

This page explains how each mode decides who gets paid each round, so you can predict your own payout before you create or join a circle.

## The rules every mode shares

- **One recipient per round.** Each round, every member contributes and one member receives the pool.
- **Everyone is paid once.** A circle with N members runs N rounds, and each member receives exactly one payout.
- **Pool size = contribution × members.** A 10-member circle at 100 USDC per round pays 1,000 USDC each round. Moistello takes no platform fee (the contract calls `apply_fee(pool, 0)`). Auction is the only mode where what you receive can be lower; see below.
- **Your position.** Once a payout order is known, the circle page shows it as **Your Position** (`#3` means you are paid in round 3), and the members list shows each member's `#position`.

## What you sign, step by step

The same steps apply in every mode. Only one of them opens your wallet.

| Step | Who | Wallet prompt? | What is sent or signed |
|---|---|---|---|
| Create circle | Organizer | **No** | The wizard settings (including payout mode, collateral % and min MoiScore) go to Moistello under your logged-in session. |
| Join circle | Member | **No** | A join request; private circles also send your invite code. |
| Start circle | Organizer | **No** | A start request once the circle is ready. |
| Contribute | Every member, every round | **Yes** | You sign the text `Moistello Contribution: <amount> <currency> to <circle name> (circle: <circle id>)`. Read it before approving: amount, currency and circle must match what you expect. |
| Receive payout | Round recipient | **No** | The smart contract releases the pool to your wallet. You do not sign to receive it. |

Choosing a payout mode never adds a signature. The mode only changes **who** the contract pays in each round.

## Random

**Wizard label:** "Random: Recipient randomly selected each round"

**How the recipient is chosen:** The smart contract's verifiable random function (VRF) sets the payout order. Nobody, including the organizer, can pick or change it.

**What you can predict:**
- You will be paid exactly once, and you will receive the full pool.
- You **cannot** know which round until the order is drawn. Once it is, check **Your Position** on the circle page.

**Good for:** Circles of people who want an equal chance and no favouritism.

## Fixed Order

**Wizard label:** "Fixed Order: Predetermined payout order"

**How the recipient is chosen:** The order is set upfront and does not change. Member `#1` is paid in round 1, `#2` in round 2, and so on.

**What you can predict:**
- Your round, from the moment your position is assigned. It is shown as **Your Position** on the circle page.
- You receive the full pool in that round.
- The wizard has no screen for arranging the order. Confirm your position with the organizer before you contribute.

**Good for:** Circles that agree an order in advance, for example by seniority or by who needs the money first.

## Auction

**Wizard label:** "Auction: Bid discount for early payout"

**How the recipient is chosen:** Each round, members who have not yet been paid bid a discount, meaning how much of the pool they are willing to give up to be paid now. The highest discount wins.

**What you can predict:**
- **If you win:** you receive the pool minus your discount.
- **If you don't win:** you get a share of the winner's discount as extra earnings.
- **Example:** The pool is 100 USDC. Alice bids 5% and Bob bids 8%. Bob wins and receives 92 USDC, and the 8 USDC is split among the other members.
- Being paid early costs you your discount, and waiting earns you shares of other members' discounts. If you wait until the last round, you are paid without bidding and receive the full pool.

**Availability:**
- On the Reputation page, auction payouts are listed as a Gold-tier benefit (MoiScore 401+). See [Reputation](/docs/reputation).
- The web app does not yet have a bidding screen.

## Vote

**Wizard label:** "Vote: Members vote on recipient"

**How the recipient is chosen:** Each round, members vote on who receives the pool. Only members who have not yet been paid can win.

**What you can predict:**
- You will still be paid exactly once and receive the full pool. What you cannot know in advance is the round.
- Platinum tier (MoiScore 601+) lists "Vote payout priority" as a benefit.

**Availability:** The wizard lets you select Vote, but the How It Works page describes vote-based payouts as **coming in a future update**. Choose Vote only if your members accept that the voting screens are not live yet.

## Quick comparison

| Mode | Who picks the recipient | Know your round in advance? | Amount you receive |
|---|---|---|---|
| Random | Contract VRF | Only after the draw | Full pool |
| Fixed Order | Set upfront | Yes | Full pool |
| Auction | Highest discount bid each round | No, you choose by bidding | Pool − your discount, plus shares of others' discounts |
| Vote | Member vote each round | No | Full pool |

## Settings next to the payout mode

The Payout step also sets these, and they apply in every mode:

- **Collateral %** (default 10%): the share of one contribution you lock as collateral. Your MoiScore tier can lower it. See [Reputation](/docs/reputation).
- **Min MoiScore**: the minimum score a member needs to join.

Late fees, grace period and strikes are explained in [Circles](/docs/circles).
