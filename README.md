# Phil Trading Hub

A white-label Deriv trading platform built on the official Deriv `dtrader-template`, with custom AI Analysis and SIGNALFORGE strategy features.

---

## Live URL

**Production:** https://philtradinghub.com

---

## Getting Started

### Login

1. Open https://philtradinghub.com
2. Click **Log In** (top right)
3. You'll be redirected to Deriv's OAuth page
4. Log in with your Deriv account
5. Grant the requested permissions (Trade, Account Management)
6. You'll be redirected back to your **Trade** screen

### Demo vs Real Account

- **Demo account** — virtual funds (e.g., $10,000 USD) — free to test
- **Real account** — real money — **trade responsibly**
- Switch accounts in the top-right header (**Demo account** dropdown → select Real account)

**Always test on demo first.**

---

## Sections

The top navigation bar has three sections:

### 1. Home (Trade Screen)

The main trading interface — powered by Deriv's official DTrader v2.

- Choose a **contract type** (Rise/Fall, Accumulators, Multipliers, Turbos, Vanillas, Higher/Lower, Touch/No Touch, Matches/Differs, Over/Under, Even/Odd)
- Select the **market** (Volatility indices, Forex, etc.)
- Set **stake** and **duration**
- Click **Buy** to place a trade

Trades appear in **Reports** (bottom left) — real contracts on Deriv's books.

### 2. Smart Trading (Auto-Trader + AI Analysis)

**Auto-Trader** (top section):

Automated trading with configurable limits:

- **Market** — use trade screen symbol or pick a specific volatility index
- **Stake** — amount per trade (USD)
- **Duration** — ticks per trade
- **Contract Type** — Rise, Fall, Over, Under, Even, Odd, Matches, Differs, Accumulators
- **Barrier** — digit 0-9 (used for Over/Under, Matches/Differs)
- **Growth Rate** — for Accumulators (e.g., 0.03 = 3%)
- **Maximum Trades** — stop after N trades
- **Stop After Consecutive Losses** — stop after N losses in a row
- **Daily Loss Limit** — stop when daily loss reaches $X
- **Take Profit** — stop when total profit reaches $X

Click **START AUTO-TRADING** to run. The status panel shows:
- Session P&L
- Trades executed / max
- Consecutive losses / limit
- Daily loss / limit
- Last trade result (WIN / LOSS)

**Trade Log** at the bottom shows the last 5 trades — index, time, stake, result, P&L.

**AI Analysis** (below Auto-Trader):

A market scanner that finds the "best" market for a chosen contract type.

- **Contract Type** — Rise/Fall, Even/Odd, Over/Under, Matches/Differs, Accumulators
- **Scan Now** — manually trigger a scan (auto-rescans every 30 seconds)
- **3 market cards** — ranked by score, with a reason
- **Apply** — sets the Auto-Trader's Market + Contract Type to the top pick

**What "best" means:**
- **Rise/Fall** — strongest directional trend (last 100 ticks)
- **Even/Odd** — most predictable parity
- **Over/Under** — digit distribution skew toward Over or Under
- **Matches/Differs** — highest digit frequency
- **Accumulators** — lowest volatility (most stable trend)

### 3. SIGNALFORGE

Six strategy cards that automatically place trades when their conditions are met.

Each card has:
- **Symbol** — volatility index (e.g., R_100, R_50, R_25)
- **Ticks** — trade duration (1 tick)
- **Stake** — USD per trade
- **Barrier** — digit 0-9 (used for Over/Under, Matches/Differs)
- **Conditions** — "Last N ticks have X% [pattern] → trade [direction]"
- **START / STOP** — toggles the strategy

**How each card works:**

| Card | Symbol | Condition | Trade |
|------|--------|-----------|-------|
| **Even/Odd (Digits)** | R_100 | Last 5 ticks ≥60% Even | `DIGITEVEN` |
| **Even/Odd (Percentages)** | R_100 | Last 50 ticks ≥60% Even | `DIGITEVEN` |
| **Over/Under (Digits)** | R_50 | Last 10 ticks ≥60% Over 5 | `DIGITOVER` (barrier 5) |
| **Over/Under (Percentages)** | R_50 | Last 50 ticks ≥60% Over 5 | `DIGITOVER` (barrier 5) |
| **Rise/Fall** | R_25 | Last 5 ticks ≥60% Rise | `CALL` |
| **Matches/Differs** | R_25 | Last 5 ticks ≥60% Differ from 5 | `DIGITDIFF` (barrier 5) |

**Trade log** — each card shows:
- **Trades** — total trades placed
- **Total P&L** — cumulative profit/loss
- **Last trade** — WIN/LOSS with P&L

**IMPORTANT:** SIGNALFORGE cards **run indefinitely** until you press **STOP** — they don't have stop rules (unlike Auto-Trader). On a real account, monitor the cards and stop any that are losing.

---

## Logout

Click **Log out** in the top-right of the navigation bar. This clears your session and redirects to the landing page.

---

## Important Risk Notes

**No AI can predict Deriv's random markets.** The AI Analysis is a **filter** — it picks the "best" market based on historical patterns. It does **not** guarantee wins.

**The house edge is real.** Deriv's payouts are less than 100% of fair odds. Long-term, the house always wins. AI/SIGNALFORGE can slightly improve win rates — but **no strategy guarantees profits**.

**Test on demo first.** Always run strategies on the demo account before using real money.

**Real account trading involves real risk.** Only trade with money you can afford to lose.

---

## Support

For issues with the platform, contact [Your Name / Email].

For Deriv account issues, contact Deriv support at https://deriv.com.

---

© 2026 Phil Trading Hub. All rights reserved.
