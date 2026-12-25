# Plan: Pump.fun 6H Paper Sprint Bot (Dec 24 Alpha)

- **Entry repository**: `/home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24`
- **Kit (read-only)**: `/home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit`
- **Reference entry (read-only, never copied byte for byte)**: `/home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint`
- **External offline sweep scratch directory (outside entry repo)**: `/home/mika/workspace/vivlos/misc/makefun/pump-sweep`

---

## 1. Objective and Judging Criteria

### Objective
Build a fresh, deterministic, zero-dependency, erasable-TypeScript (`Node 22+`, entrypoint `node main.ts`) paper-trading bot for the make.fun bounty **Pump.fun 6H Paper Sprint (Dec 24 Alpha): Free Entry, Top 10 Paid** (`u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b`), maximizing Net PnL in lamports while satisfying every guardrail, determinism check, and transcript-gate rule ahead of the `2026-12-25T12:55:00Z` deadline (~10 hours remaining). Keep execution tight: one build pass, at most two fast offline sweep rounds, and one local Docker grading pass (two consecutive runs to verify `result_sha256` determinism).

### Quoted Judging Criteria (`RULES.txt` & `competition.yaml`)

From `RULES.txt`:
> Pump.fun 6H Paper Sprint (Dec 24 Alpha): Free Entry, Top 10 Paid
>
> Scored strictly by house template `pumpfun-replay` on `pumpfun-forward-6h` using `net_pnl`. Paper money only; no real funds traded.
>
> Everything your entry runs must be in its repository at the submitted commit, where it is checked and reviewed: this competition takes no environment secrets, so nothing your entry runs sits outside it.

From `competition.yaml` (`competition.resolution.summary` and `competition.resolution.criteria`):
> "Net PnL on the 6 hours of pump.fun chain data that start when the final phase opens, scored by the house template pumpfun-replay; the places go by Net PnL among entries that meet the guardrails, highest first: 1st place goes to the highest Net PnL, and a net PnL above 0 SOL after every fee only qualifies an entry for a place, so one that qualifies but ranks below the paid places wins nothing, and the prizes are paid from escrow on chain."
>
> - "Template: the house template pumpfun-replay, the harness, scorer, leaderboard and sandbox limits of the house's own pump.fun replay competitions; the sponsor wrote none of the scoring and uploaded no code or data"
> - "Harness: agent-fun/replay/v2 in a sandbox with no network, each entry executed twice; the two action logs must match byte for byte"
> - "Window: 6 hours of SOL-quoted, non-mayhem pump.fun bonding-curve events the house collects from the moment the final phase opens, frozen before grading; entries close before any of it exists"
> - "Minimum bar: a round trip of at least 0.01 SOL on each of at least 20 coins and a maximum drawdown of 50% or less; entries that miss it rank below every entry that meets it"
> - "Ranking: Net PnL (Net PnL (lamports)), higher is better; an entry whose two executions disagree is not ranked"
> - "Beat holding cash: a prize goes only to an entry whose net PnL is more than 0 SOL after every fee; an entry at 0 SOL or below keeps its rank, and a place no prize-eligible entry takes refunds to the sponsor"
> - "Statistical tie: a 90% bootstrap interval over coins sits next to every net PnL; two entries are marked when the 90% interval of their per-coin difference contains 0, and the ranking still follows Net PnL"
> - "House bots: a house bot that finishes in a paid place holds that place, and that place's prize is not awarded; no entry moves up to take it, and that prize refunds to the sponsor"
> - "Transcripts: an entry is valid only with the transcripts of the agent sessions that built it"
> - "Escrowed: the $2 is held on chain from approval; the result is posted on chain, open to challenge, and each winner claims to the wallet that signed the entry"

### Verified Competition & Harness Facts (`competition.yaml`, `RULES.txt`, `kit.json`, `dataset/manifest.json`)
- **Schedule**:
  - Opened: `2026-12-24T18:50:18Z`
  - Entries close (dev phase ends): `2026-12-25T12:55:00Z`
  - Final phase (unseen 6h chain window): `2026-12-25T12:55:00Z` to `2026-12-25T18:55:00Z`
  - Submission rule: `Force_Last`, `max_per_day: 5`, `transcripts_required: true`, `license: osi`, `repo_created_after_open: true`, `env_secrets: false`.
- **Harness & Runtime**:
  - Harness kind: `pumpfun-replay/v2`, protocol `agent-fun/replay/v2`, runtimes `node22` / `python3.13` (grader runs Node `22.23.4`, fixed command `node main.ts`).
  - Sandbox limits: `cpus: 1`, `memory_mb: 1024`, `pids: 64`, `wall_budget_sec: 1800`, no network.
  - Dev dataset: `dataset/manifest.json` reports `dataset_sha256: 823ea8a5991165bdcfb0b1ad3c36f69c19242e91539f35d29de3f5e0baec0e50` (same 24h `src-calib` dev window, slots `464338663..464741876`, 128,058 events across `part-00000..00002.ndjson.gz`, `sample: sha256 mod 16 == 15`); `kit.json` stores the canonical manifest digest `dataset_sha256: b661ceee26070f1f07eced009b43dda699e1e96d40a6724c7e72273b1e3715a9` used by `phaseSeed(...)`.
- **Capital, Caps, Latency & Fees**:
  - Starting capital: `10,000,000,000` lamports (`10 SOL`).
  - `max_open_positions: 5`
  - `max_order_bps_of_real_reserve: 100` (all buys on one mint in one reply share a 1.00% cap of decision-time `real_quote_reserves`).
  - `max_orders_per_batch: 16`
  - `shorts: false`, `leverage: false`
  - `latency_slots: 2` (orders decided on slot `s` fill at slot `s + 2`).
  - Fees: `protocol_bps_fallback: 95`, `creator_bps_fallback: 30`, `base_fee_lamports: "5000"`, `priority_fee_lamports: "100000"` (`105,000` lamports total tx fee per filled, failed, or force-closed order; rejected orders pay `0`), `failed_tx_bps: 200` (2.00% seeded failure rate).
- **Guardrails & Metric**:
  - Primary metric: `Net PnL (lamports)` (`performance.metrics.net_pnl_lamports`), higher is better; tie-break by earlier receipt then lower entry id.
  - `min_fills: 0`, `min_distinct_mints: 20`, `round_trips.min_buy_lamports: "10000000"` (`0.01 SOL` buy spend required in a closed round trip for a coin to count toward the 20-coin minimum), `max_drawdown: "0.500000000"` (`<= 50%`), `prize_requires_beating_hold_cash: true` (`net_pnl > 0`).
- **Paid Places ($2.00 USDC total escrowed across Top 10, `house_holds_places: true`)**:
  - 1st `$0.62` (31%), 2nd `$0.43` (21.5%), 3rd `$0.30` (15%), 4th `$0.21` (10.5%), 5th `$0.15` (7.5%), 6th `$0.10` (5%), 7th `$0.07` (3.5%), 8th `$0.05` (2.5%), 9th `$0.04` (2%), 10th `$0.03` (1.5%).
- **Transcript Gate (`RULES.txt`)**:
  - Must pass `transcripts_present`, `transcripts_recorded` (`handed_over_places none`), `thinking_wellformed`, `thinking_in_window`, `thinking_committed`, `thinking_reproduces` (`>= 30%`, `main.ts` has `>= 1` authored line), `thinking_on_task` (`>= 3` of `hello`, `batch`, `orders`, `slot`), `thinking_turns` (`>= 5` assistant turns), `thinking_revised` (`>= 2` assistant messages editing a source file), `transcripts_run_record`, and `thinking_own_work`.

---

## 2. Files to Create / Touch vs. Files NOT to Touch

### Files Created or Touched in Entry Repository (`/home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24`)

| File | Phase | Action & Constraints |
|---|---|---|
| `plan.md` | Plan (this turn) | Written now; only file created during plan mode. |
| `strategy.ts` | Build | Authored fresh from scratch (never copied byte-for-byte from the reference entry or any kit baseline). Zero dependencies, erasable TypeScript only (`Node 22+`). Exports `Params`, `DEFAULT_PARAMS`, and `createStrategy`. Revised at least twice across the build/tuning session to satisfy `thinking_revised`. |
| `main.ts` | Build | Authored fresh from scratch, strictly **under 2,000 bytes**. Imports `runBot` from `./vendor/makefun-bot.ts` and `createStrategy`, `DEFAULT_PARAMS` from `./strategy.ts`, and runs `await runBot(...)`. Zero dependencies, erasable TypeScript only. |

### External Scratch Files Touched (Outside Entry Repo — Never Committed to Entry Repo)
In `/home/mika/workspace/vivlos/misc/makefun/pump-sweep`:

| File | Action |
|---|---|
| `/home/mika/workspace/vivlos/misc/makefun/pump-sweep/sim.ts` | Repoint `vendor/makefun-bot.ts` import from `../entry-pumpfun-sprint/vendor/makefun-bot.ts` to `../entry-pumpfun-sprint-dec24/vendor/makefun-bot.ts`. |
| `/home/mika/workspace/vivlos/misc/makefun/pump-sweep/backtest.ts` | Repoint `strategy.ts` import from `../entry-pumpfun-sprint/strategy.ts` to `../entry-pumpfun-sprint-dec24/strategy.ts` and update `COMPETITION_SLUG` to `'u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b'`. |
| `/home/mika/workspace/vivlos/misc/makefun/pump-sweep/sweep.ts` | Repoint `strategy.ts` import from `../entry-pumpfun-sprint/strategy.ts` to `../entry-pumpfun-sprint-dec24/strategy.ts` and update `COMPETITION_SLUG` to `'u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b'`. |

### Files That Must NOT Be Touched or Copied
1. **The kit (`/home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit/**`) is strictly READ-ONLY.** `grade-local` checks every file's SHA-256 and size against `kit.json` before running.
2. **No kit baseline (`baselines/**`) may be copied** into the entry repository.
3. **The reference entry (`/home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint/**`) is strictly READ-ONLY.** Never copy its `strategy.ts` or `main.ts` byte-for-byte; author fresh files in `entry-pumpfun-sprint-dec24`.
4. **`vendor/makefun-bot.ts`** is already present in `entry-pumpfun-sprint-dec24` as a byte-for-byte copy of `sdk/ts/makefun-bot.ts` (`sha256: 4e243d4a0adce99b66b6124dd5a9c06867a92f7a0dd03dc6d65195f2f9ebbf08`, `30,064` bytes) and is the **only** kit file permitted to be copied into the entry repo. Do not modify it.
5. **Existing scaffold files in `entry-pumpfun-sprint-dec24`**: leave `.makefun/owner.json`, `LICENSE`, `README.md` (already carries the three live Dec 24 make.fun badges), and `.gitignore` (already ignores `out/`, `*.tar.gz`, `*.log`, `*.tmp`, `.DS_Store`) intact.
6. **Never commit `out/`, `pump-sweep/`, transcript bundles (`*.tar.gz`), wallet keypairs, or temporary logs** into `entry-pumpfun-sprint-dec24`.

---

## 3. Strategy Design

### Overview & Reference Baseline
The fresh implementation follows the validated architecture of our Dec 21 reference strategy — **organic-breadth momentum + one-stage pyramiding + tiered trailing stop + stagnation exit + elapsed-slot guardrail probes** — authored cleanly from scratch in `strategy.ts` and `main.ts`. On the Dec 24 kit's frozen dev dataset, the reference parameterisation yields `+2.343 SOL` in `sim.ts` (`+2.348 SOL` in Dec 21 `grade-local`), `exTop3 = +0.349 SOL`, `2x fees = +1.508 SOL`, `60` qualifying mints, `max_drawdown = 0.0803`, and is positive (`+0.19` to `+0.72 SOL`) and guardrail-compliant (`27–33` qualifying mints, `dd <= 0.06`) on all four 6-hour slices of the 24-hour dev window.

### Module Contract
- `strategy.ts` exports:
  - `export interface Params { ... }` (JSON-serializable parameter block compatible with `pump-sweep/backtest.ts` and `pump-sweep/sweep.ts`).
  - `export const DEFAULT_PARAMS: Params = { ... }` (initialized to the reference parameterisation below, updated only if a swept variant cleanly beats it under Section 3.8).
  - `export function createStrategy(params: Params = DEFAULT_PARAMS): Bot` (creates isolated per-run closure state with `onHello` and `onBatch`; zero module-level mutable state).
- `main.ts` (< 2,000 bytes): imports `runBot` from `./vendor/makefun-bot.ts` and `createStrategy`, `DEFAULT_PARAMS` from `./strategy.ts`, and runs `await runBot(createStrategy(DEFAULT_PARAMS))` (optional `onDone` logging to `stderr` only).

### 3.1 Per-Coin Features Computed from the Batch Stream
Maintain a `Map<Pubkey, MintBook>` updated exclusively from `batch.events` in chain order:
- **Per-mint stored state (`MintBook`)**:
  - Lifecycle: `createdSlot: number`, `creator: Pubkey | null`, `complete: boolean`, `lastSlot: number`.
  - Rolling trade tape: array of `{ slot, sol, isBuy, user, price, realSol }` with an advancing `cursor` index, pruned lazily whenever `slot - entry.slot > retainSlots` where `retainSlots = Math.max(medWindowSlots, 2 * fastWindowSlots, sellWindowSlots) + 5` (compact array once `cursor > 64 && cursor * 2 >= tape.length`).
  - Cumulative stats: `allBuyers: Set<Pubkey>`, `peakPrice: number`, `protoBps: bigint`, `creatorBps: bigint` (updated whenever a `TradeEvent` carries `BigInt(e.fee_basis_points) > 0n`, defaulting to `hello.fees.protocol_bps_fallback` / `creator_bps_fallback`).
- **Event ingestion per batch**:
  - `CreateEvent`: initialize/update `createdSlot = e.slot`, `creator = e.creator`, `peakPrice = max(peakPrice, vq / vt)`.
  - `TradeEvent`: compute `sol = Number(BigInt(e.quote_amount)) / 1e9`, `price = Number(BigInt(e.virtual_quote_reserves)) / Number(BigInt(e.virtual_token_reserves))`, `realSol = Number(BigInt(e.real_quote_reserves)) / 1e9`; append to tape; add `e.user` to `allBuyers` when `e.is_buy`; update `peakPrice` and fee bps; add `e.mint` to the batch's `activeMints` set.
  - `CompleteEvent`: mark `complete = true`.
- **Snapshot features (`MintFeatures`) computed on demand for held mints and `activeMints`** over `wFast = 25` slots, `wMed = 75` slots, `wSell = 12` slots:
  1. `realSol = Number(curve.real_quote_reserves) / 1e9` and `markPrice = Number(curve.virtual_quote_reserves) / Number(curve.virtual_token_reserves)`.
  2. `ageSlots = slot - book.createdSlot`.
  3. Fast window `[slot - wFast, slot]`: `buySolFast`, `sellSolFast`, `netSolFast = buySolFast - sellSolFast`, `buyRatioFast = buySolFast / (buySolFast + sellSolFast + 1e-9)`, `distinctBuyersFast` (unique buyers in fast window), `avgBuySolFast = buySolFast / buyTradesFast` (0 if none), `topBuyerShareFast = maxBuyerSolFast / buySolFast` (anti-wash / anti-concentration), `maxSingleSellFast`, `creatorSellFast` -> `creatorDumping = creatorSellFast >= 0.5`.
  4. Preceding fast window `[slot - 2*wFast, slot - wFast)`: `netSolPrevFast` -> `inflowAccel = netSolFast - netSolPrevFast`.
  5. Price trend & drawdown: `priceChangeFast = markPrice / refFast - 1` (where `refFast` is the last tape price strictly before `slot - wFast`, else the first tape price inside `[slot - wFast, slot]`), `drawdownFromPeak = peakPrice > 0 ? max(0, 1 - markPrice / peakPrice) : 0`.
  6. Short sell window `[slot - wSell, slot]`: `sellSolRecent` (sum of sell SOL).
  7. Lifetime breadth: `totalDistinctBuyers = book.allBuyers.size`.

### 3.2 Entry Rule & Ranking
Evaluate every `mint` in `activeMints` that is not complete, not held, has no pending buy/sell, and is off cooldown (`cooldownUntilSlot <= slot`). A candidate passes when **all** of the following hold (reference defaults shown):
- Reserve band: `minEntryReserveSol (22) <= realSol <= maxEntryReserveSol (60)`.
- Maturity: `ageSlots >= minAgeSlots (25)` (and `<= maxAgeSlots` if `maxAgeSlots > 0`; default `0` = off).
- Organic inflow & breadth: `netSolFast >= minNetInflowFast (5.0)`, `buyRatioFast >= minBuyRatioFast (0.56)`, `distinctBuyersFast >= minDistinctBuyersFast (12)`, `totalDistinctBuyers >= minTotalBuyers (70)`.
- Anti-concentration: `topBuyerShareFast <= maxTopBuyerShare (0.22)`, `avgBuySolFast <= maxAvgBuySol (1.0)`.
- Controlled momentum without chasing exhaustion: `minPriceChangeFast (0.03) <= priceChangeFast <= maxPriceChangeFast (0.55)`, `inflowAccel >= minInflowAccel (0.0)`, `drawdownFromPeak <= maxEntryDdFromPeak (0.25)`.
- Distribution / rug veto: `maxSingleSellFast <= maxRecentSingleSellSol (1.8)`, `maxSingleSellFast <= maxRecentSellReserveFrac (0.12) * realSol`, `sellSolRecent <= maxRecentSellVolSol (4.5)`, and `!creatorDumping`.

Rank passing candidates descending by composite score:
```ts
score =
  (f.netSolFast / Math.max(f.realSol, 1)) * 40 +
  Math.min(f.distinctBuyersFast, 30) * 1.5 +
  Math.min(f.totalDistinctBuyers, 200) * 0.1 +
  Math.max(0, f.inflowAccel) * 2 -
  f.maxSingleSellFast * 3;
```
Break any exact score tie by base58 `mint` code-unit order (`a < b ? -1 : a > b ? 1 : 0`).

### 3.3 Position Sizing & One-Stage Pyramiding
All order amounts are exact `BigInt` lamports:
- **Reserve safety shave**: `safeCap = (state.maxBuyLamports(mint) * 98n) / 100n` (leaves a 2% cushion below the 100 bps real-reserve cap against mark-vs-trade offset differences). Send at most **one buy per mint per batch**.
- **Qualifying buy floor**: `MIN_QUALIFYING_BUY_LAMPORTS = 12_000_000n` (`0.012 SOL`), ensuring integer floor rounding in `quoteBuyExactIn` never drops a filled buy below the `10_000_000n` (`0.01 SOL`) round-trip guardrail.
- **Initial entry size**:
  - `baseTarget = solToLamports(targetEntrySol)` (`0.8 SOL`), halved when `ddSoft` is active.
  - `equityCap = (equity * BigInt(maxSingleBuyEquityBps)) / 10_000n` (`1000 bps` = 10% of equity), halved when `ddSoft` is active.
  - `deployable = availCash - txFeeReserve - txFee`.
  - `spend = min(scaledTarget, equityCap, safeCap, deployable)`; emit buy with `max_slippage_bps = entryMaxSlippageBps (700)` if `spend >= 12_000_000n`.
- **One-stage pyramiding (`maxPyramids = 1` default)**:
  - Evaluated over held mints in sorted `mint` order only when `!ddHard && !ddSoft`.
  - Skip probes, mints already queued/pending buy or sell, or positions with `pyramidCount >= maxPyramids` or `slot - lastBuySlot < pyramidCooldownSlots (12)`.
  - Confirm winner momentum: `unrealizedRet >= pyramidMinGainPct (0.12)`, `ddFromHigh <= pyramidMaxPullbackFromPeak (0.12)`, `netSolFast >= pyramidMinNetInflowFast (1.5)`, `distinctBuyersFast >= pyramidMinBuyersFast (5)`, `maxSingleSellFast <= maxRecentSingleSellSol (1.8)`, and `!creatorDumping`.
  - Per-mint concentration cap: `maxMintAlloc = (equity * BigInt(maxMintAllocBps)) / 10_000n` (`2200 bps` = 22% of equity); `remainingBudget = maxMintAlloc - pos.cost_lamports`.
  - `addSpend = min(remainingBudget, safeCap, deployable)`; emit buy (`entryMaxSlippageBps = 700`) if `addSpend >= max(minPyramidSol (0.025 SOL), 12_000_000n)`.

### 3.4 Exit Rules (Stop Loss, Tiered Trailing Stop, Time & Stagnation Stops, Retries)
Evaluate exits **first** every batch across `[...state.positions.keys()].sort(cmpMint)`. Skip complete curves (harness closes via `_complete_<n>`) and mints with a pending sell.
- **Net liquidation valuation** (`quoteNetSellLamports`): mirror the bonding-curve sell math in `BigInt`:
  - `rawQ = (tokens * vq) / (vt + tokens)`, clamped to `real_quote_reserves`, minus `ceilDiv(q * protoBps, 10_000n) + ceilDiv(q * creatorBps, 10_000n) + txFee`, floored at `0n`.
  - `unrealizedRet = Number(net - pos.cost_lamports) / Number(pos.cost_lamports)`.
- Maintain `PosMeta`: `{ entrySlot, lastBuySlot, peakPrice, peakGainPct, pyramidCount, isProbe, pendingExit, boughtLamports, lastNewHighSlot }`. Update `peakPrice` / `lastNewHighSlot` on new highs and `peakGainPct` on higher `unrealizedRet`.
- Trigger a full 100% sell (`token_amount: pos.token_amount`) whenever `availCash >= txFee` and **any** rule fires:
  1. **Failed/rejected exit retry (`pm.pendingExit === true`)**: immediately re-submit with `emergencyExitSlippageBps = 7500`.
  2. **Probe exit (`pm.isProbe`)**: `slot - entrySlot >= probeHoldSlots (8)` OR `unrealizedRet <= -0.06` OR `unrealizedRet >= 0.08`.
  3. **Stop-loss**: `unrealizedRet <= -effStop`, where `effStop = ddHard ? min(stopLossPct, 0.14) : stopLossPct (0.26)`.
  4. **Tiered trailing stop**: once `peakGainPct >= effTrailArm` (`0.20`, or `<= 0.15` under `ddHard`), exit when `ddFromHigh >= effTrailDrop`, where `effTrailDrop = peakGainPct >= tightTrailArmPct (0.65) ? tightTrailDropPct (0.10) : (ddHard ? min(trailDropPct, 0.10) : trailDropPct (0.20))`.
  5. **Time stop**: `slot - entrySlot >= effMaxHold` (`maxHoldSlots = 400`, capped at `<= 400` under `ddHard`).
  6. **Stagnation exit**: `slot - lastNewHighSlot >= stagnationSlots (160)` AND `unrealizedRet < stagnationKeepGainPct (0.12)` (recycles stagnant slots).
  7. Normal exit slippage: `exitMaxSlippageBps = 3500` (wide enough to fill reliably across 2-slot latency).

### 3.5 Caps, Drawdown Guard, and Cooldowns
- **5-position cap (`max_open_positions = 5`)**: track `committed = state.committedPositionCount() + queuedBuyMints.size`. When `elapsed >= probeStartSlots` and `qualifyingMints.size + openQualifying < probeTargetMints`, reserve `1` slot (`effectiveMaxPos = max(1, maxPos - 1)`) so strategy entries never starve guardrail probes.
- **1%-of-real-reserve cap (`100 bps`)**: enforced via `safeCap` (98% of `state.maxBuyLamports(mint)`) and max 1 buy per mint per batch.
- **16-orders-per-batch cap**: queue in strict priority order (1) exits & exit retries, (2) guardrail probes, (3) pyramids, (4) ranked new entries; stop queueing once `orders.length >= state.hello.caps.max_orders_per_batch`.
- **Cash cushion**: start each batch with `availCash = state.freeCashLamports()`; decrement `availCash` by `txFee` on every queued sell and `spend + txFee` on every queued buy; reserve `txFeeReserveSol = 0.05` (`50_000_000n`) strictly for future exit tx fees.
- **Drawdown guard (`<= 0.50` cap)**:
  - Compute `equity = state.cash + sum(holdingNets)` each batch; track `peakEquity` and `currentDd = Number(peakEquity - equity) / Number(peakEquity)`.
  - `ddSoftThrottle = 0.22`: halve entry sizing and pause pyramiding.
  - `ddHardStop = 0.35`: halt new strategy entries and pyramiding, tighten stop-loss/trailing stops (`0.14` / `0.10`), keeping a `15%` safety buffer above the `0.50` cliff. (Only tiny `0.012 SOL` probes remain allowed while `currentDd < 0.42`.)
- **Per-mint cooldowns** (`cooldownUntilSlot: Map<Pubkey, number>`):
  - After a full position close: `winCooldownSlots = 60` if realized trip cash flow `> 0n`, else `lossCooldownSlots = 250`.
  - After a rejected or failed buy: `failBuyCooldownSlots = 15`.

### 3.6 Guardrail Probes (`>= 20` Distinct Mints & `>= 20` Round Trips `>= 0.01 SOL`)
- **Confirmed round-trip accounting**: track `openTripBought` and `openTripFlow` from `batch.fills`. On `status === 'filled'`:
  - `buy`: add `BigInt(f.quote_lamports)` to `openTripBought`, subtract `quote + txFee` from `openTripFlow`.
  - `sell` (including harness closes `_complete_*`, `_flatten_*`, `_writeoff_*`): add `quote - txFee` to `openTripFlow`; if `!state.positions.has(f.mint)`, add `f.mint` to `qualifyingMints` whenever `(openTripBought.get(f.mint) ?? 0n) >= 10_000_000n`, set cooldown, and clear trip state.
  - `failed` tx: deduct `txFee` from `openTripFlow`; if `side === 'sell'` and still held, set `pm.pendingExit = true`.
- **Window-agnostic elapsed-slot schedule**:
  - Record `firstSlot` on the first batch (`elapsed = slot - firstSlot`).
  - Target `probeTargetMints = 24` (+4 buffer above the required 20).
  - Starting at `probeStartSlots = 2000` (~13 min), compute `expectedQualified = min(24, floor((elapsed - 2000) / 1000) + 1)`. By `elapsed = 25,000` slots (~2.7 hours — less than half of a 6-hour final window), all 24 qualifying round trips are guaranteed even if zero main-strategy entries fire.
  - When `qualifyingMints.size + openQualifying < expectedQualified` and a position slot is free (`currentDd < 0.42`, `deployable >= 12_000_000n`), pick the active, non-complete, non-held, non-qualified, off-cooldown mint with `safeCap >= 12_000_000n`, `realSol >= 2.5`, `ageSlots >= 15`, `netSolFast >= 0`, maximizing `distinctBuyersFast` (tie-broken by `mint` code-unit order), and send a `12_000_000n` (`0.012 SOL`) buy at `max_slippage_bps = 700` marked `isProbe = true`, exiting after `probeHoldSlots = 8`.

### 3.7 Determinism Guarantees
1. **Zero nondeterministic APIs**: no `Date.now()`, `new Date()`, `performance.now()`, `Math.random()`, `crypto`, `process.env`, filesystem, or network calls in `main.ts` or `strategy.ts`.
2. **Pure chain-slot clock**: all rolling windows, hold durations, cooldowns, and probe schedules depend exclusively on `batch.slot` and `event.slot`.
3. **Exact `BigInt` lamport math**: cash, reserve caps, order amounts, liquidation quotes, and qualifying trip thresholds use `BigInt` (`state.maxBuyLamports`, `state.freeCashLamports`).
4. **Canonical sorting & tie-breaking**: held-position scans, candidate rankings, and probe selections sort deterministically and break all ties by base58 `mint` code-unit order (`a < b ? -1 : a > b ? 1 : 0`).
5. **Isolated closure state & deterministic IDs**: zero module-level mutable state; every `client_id` is assigned via `state.clientId()` (`o1`, `o2`, ...) in deterministic queue order; no PRNG needed (if ever needed, only seeded from `state.hello.seed`).
6. **Clean stdout**: `stdout` is owned solely by `vendor/makefun-bot.ts`; any optional diagnostic line uses `console.error`.

### 3.8 Concrete Sweep Hypotheses (At Most THREE Single-Parameter Changes)
Inspection of the reference strategy's 71 trips on the dev window (`+2.343 SOL`, `max_drawdown = 0.0803`, 48 non-probe strategy trips, 20 wins) reveals three specific structural bottlenecks worth testing cleanly as **single-parameter ablations** (strictly within `<= 2` sweep rounds):

1. **Change 1 — Relax `maxHoldSlots` (`400` -> `[600, 900, 1200]`)**:
   - *Rationale*: 7 of the 20 winning reference trips (`+0.435`, `+0.344`, `+0.334`, `+0.246`, `+0.130`, `+0.068`, `+0.053` SOL) were forcibly exited right at `400` slots (~2.6 min) while still profitable, even though `stagnationSlots = 160` already evicts stalled trades under `+12%` and the tiered trailing stop protects gains. Relaxing `maxHoldSlots` lets sustained runners ride further toward graduation without paying a second `2.5%` round-trip fee to re-enter.
2. **Change 2 — Add a second pyramid stage (`maxPyramids`: `1` -> `[2, 3]`)**:
   - *Rationale*: Under the 1%-of-real-reserve cap, an initial entry at `22–35 SOL` deploys only `0.22–0.35 SOL` (`2.2–3.5%` of capital), leaving ~85–90% of cash idle (`max_drawdown` was only `8.0%` vs the `50%` cap). Allowing 2–3 confirmation-gated add-ons (still bounded by `maxMintAllocBps = 2200`, `pyramidCooldownSlots = 12`, and paused under `ddSoft`) keeps initial loss on losers identical while compounding confirmed runners.
3. **Change 3 — Lower `minEntryReserveSol` (`22` -> `[14, 16, 18]`)**:
   - *Rationale*: At `22 SOL`, the reference strategy makes only ~12 real strategy entries per 6-hour window (high single-window variance, reflected in the Dec 21 final-window `-0.075 SOL` outcome). Lowering the reserve floor to `14–18 SOL` still clears `maxBuyLamports >= 0.14 SOL` (tiny fixed-fee drag), broadens real 6-hour trade count toward ~18–25 coins, and captures earlier multiple expansion while keeping `minTotalBuyers = 70`, `minDistinctBuyersFast = 12`, and `maxTopBuyerShare = 0.22` anti-rug filters intact.

**Sweep & Adoption Rule (max 2 rounds)**:
- **Round 1**: Evaluate the baseline + the 8 single-parameter runs (`maxHoldSlots` in `[600, 900, 1200]`, `maxPyramids` in `[2, 3]`, `minEntryReserveSol` in `[14, 16, 18]`) across 4 `FAIL_KEYS`, `2x` fees, `exTop3`, and all four 6-hour slices.
- **Round 2 (optional, only if >= 2 single changes strictly improve robust PnL)**: Test combinations of ONLY the winning single changes (`<= 6` combinations).
- **Strict adoption bar**: Replace a reference default ONLY if the variant clearly beats `+2.35 SOL` on dev Net PnL, improves or maintains positive `exTop3` and `2x`-fee PnL, stays positive across all 4 `FAIL_KEYS` and at least 3 of 4 6-hour slices (with zero slices blowing up), keeps `max_drawdown <= 0.30`, and satisfies every guardrail (`qualMints >= 24`). If no variant clearly wins on both PnL and robustness, ship the reference parameterisation fresh.

---

## 4. Ordered, Runnable Execution Steps

Set shell paths once per command block:
```bash
KIT=/home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit
REPO=/home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24
SWEEP=/home/mika/workspace/vivlos/misc/makefun/pump-sweep
```

### Step (a): Confirm `vendor/makefun-bot.ts` SHA-256 and Repo Hygiene
```bash
sha256sum "$REPO/vendor/makefun-bot.ts" "$KIT/sdk/ts/makefun-bot.ts"
# Both must print: 4e243d4a0adce99b66b6124dd5a9c06867a92f7a0dd03dc6d65195f2f9ebbf08
git -C "$REPO" status
```
Commit `plan.md` first (or commit it cleanly at the start of the build phase):
```bash
git -C "$REPO" add plan.md
git -C "$REPO" commit -m "docs: add strategy and verification plan for Dec 24 sprint"
```

### Step (b): Author `strategy.ts` and `main.ts` Fresh
1. Write `$REPO/strategy.ts` from scratch implementing Section 3 (`Params`, `DEFAULT_PARAMS`, `createStrategy`, rolling tape, feature engine, entry/pyramiding/exit logic, caps, drawdown guard, cooldowns, elapsed-slot guardrail probes, deterministic tie-breaking).
2. Write `$REPO/main.ts` from scratch strictly **under 2,000 bytes** invoking `runBot` with `createStrategy(DEFAULT_PARAMS)`.
3. Syntax-check under Node 22+ and verify `main.ts` byte count:
```bash
node --check "$REPO/strategy.ts" && node --check "$REPO/main.ts" && wc -c "$REPO/main.ts"
# wc -c must be < 2000 bytes
```
4. Commit the initial working bot:
```bash
git -C "$REPO" add strategy.ts main.ts
git -C "$REPO" commit -m "feat: implement fresh organic-breadth momentum strategy and entrypoint"
```

### Step (c): Repoint Sweep Harness & Run Baseline + <= 3 Variants (Max 2 Sweep Rounds)
1. Update the three files in `$SWEEP` (outside `$REPO`):
   - `$SWEEP/sim.ts`: repoint shim import to `../entry-pumpfun-sprint-dec24/vendor/makefun-bot.ts`.
   - `$SWEEP/backtest.ts`: repoint strategy import to `../entry-pumpfun-sprint-dec24/strategy.ts` and set `COMPETITION_SLUG = 'u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b'`.
   - `$SWEEP/sweep.ts`: repoint strategy import to `../entry-pumpfun-sprint-dec24/strategy.ts` and set `COMPETITION_SLUG = 'u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b'`.
2. Run the fresh baseline backtest with 6-hour slices to confirm parity with the reference (`~+2.34 SOL`, `60` coins, `dd ~0.08`, all 4 slices compliant):
```bash
node "$SWEEP/backtest.ts" "$KIT" --slices
```
3. **Sweep Round 1** (one-at-a-time testing of the 3 single-parameter changes):
```bash
node "$SWEEP/sweep.ts" "$KIT" '{}' '{"maxHoldSlots":[400,600,900,1200]}' 10
node "$SWEEP/sweep.ts" "$KIT" '{}' '{"maxPyramids":[1,2,3]}' 10
node "$SWEEP/sweep.ts" "$KIT" '{}' '{"minEntryReserveSol":[14,16,18,22]}' 10
```
Inspect 6-hour slices on any promising single-change candidate with `node "$SWEEP/backtest.ts" "$KIT" '<json>' --slices`.
4. **Sweep Round 2 (conditional, max 1 more round)**: Only if `>= 2` single changes clearly improved both dev Net PnL and 6-hour slice stability, test their combinations (at most `<= 6` combos) via `$SWEEP/sweep.ts` and verify `--slices` on the winner.
5. **Revise `strategy.ts`** (applying the winning variant parameters if one passes Section 3.8's adoption bar, or applying any edge-case/hygiene refinement found during backtesting so `strategy.ts` has `>= 2` assistant file writes for `thinking_revised`), re-verify `node "$SWEEP/backtest.ts" "$KIT" --slices`, and commit:
```bash
git -C "$REPO" add strategy.ts
git -C "$REPO" commit -m "tune: lock validated strategy parameters after offline sweep"
```

### Step (d): Grade for Real with Docker (`grade-local`) — Twice for Determinism
Run from the kit directory using `--driver docker --worktree` (and then on committed `HEAD` without `--worktree`):
```bash
cd "$KIT"
node cli/makefun.mjs grade-local --kit "$KIT" --bot "$REPO" --driver docker --worktree
node cli/makefun.mjs grade-local --kit "$KIT" --bot "$REPO" --driver docker --worktree
```
Confirm both consecutive runs print the **exact same `result_sha256`**, `constraints.compliant: true`, and all passing numbers in Section 5. If time comfortably permits, optionally check coin-resampling stability:
```bash
cd "$KIT"
node cli/makefun.mjs grade-local --kit "$KIT" --bot "$REPO" --driver docker --worktree --stress 10 --stress-jobs 2
```

### Step (e): Final Commit Verification, Transcript Bundle & Pre-Submit `check`
1. Verify clean working tree (zero untracked scratch files, zero `out/` or `*.tar.gz` staged, zero kit changes):
```bash
git -C "$REPO" status
git -C "$REPO" log --oneline -n 5
```
2. Run a final `grade-local` on committed `HEAD` (without `--worktree`) to confirm the exact submitted commit matches:
```bash
cd "$KIT"
node cli/makefun.mjs grade-local --kit "$KIT" --bot "$REPO" --driver docker
```
3. Bundle session transcripts outside the repo (e.g., `/tmp/dec24-transcripts.tar.gz`) and run the site's pre-submit check:
```bash
cd "$KIT"
node cli/makefun.mjs check --kit "$KIT" --repo "$REPO" --transcripts /tmp/dec24-transcripts.tar.gz
```

---

## 5. Definition of Done & Verification Criteria

### Exact Verification Commands
1. **Shim SHA-256 & `main.ts` size**:
   ```bash
   sha256sum /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24/vendor/makefun-bot.ts \
             /home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit/sdk/ts/makefun-bot.ts
   wc -c /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24/main.ts
   ```
2. **Two consecutive Docker `grade-local` runs (determinism + dev score)**:
   ```bash
   cd /home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit
   node cli/makefun.mjs grade-local --kit . --bot /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24 --driver docker --worktree
   node cli/makefun.mjs grade-local --kit . --bot /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24 --driver docker --worktree
   ```
3. **Committed `HEAD` grade + pre-submit `check`**:
   ```bash
   cd /home/mika/workspace/vivlos/misc/makefun/kits/u-bryanphan-pump-fun-6h-paper-sprint-dec-24-476f775b-kit
   node cli/makefun.mjs grade-local --kit . --bot /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24 --driver docker
   node cli/makefun.mjs check --kit . --repo /home/mika/workspace/vivlos/misc/makefun/entry-pumpfun-sprint-dec24 --transcripts <transcripts.tar.gz>
   ```

### Passing Numbers & Gates

| Criterion | Must Pass | Notes |
|---|---|---|
| Determinism (`result_sha256`) | Two consecutive `grade-local` runs print the **exact same `result_sha256`** | Internal dual-run also matches byte-for-byte |
| Net PnL (`net_pnl_lamports`) | `> 0` (`> 0.0 SOL`) AND `>= +2.35 SOL` (no lower than reference `+2.35 SOL` unless a variant clearly wins on out-of-slice robustness) | Beats holding cash (`prize_requires_beating_hold_cash: true`) |
| Distinct coins (`distinct_mints`) | `>= 20` | Reference hits ~`59–60` on dev and `27–33` per 6h slice |
| Qualifying round trips (`>= 0.01 SOL`) | `>= 20` round trips of `>= 10,000,000` lamports across `>= 20` distinct mints (`constraints.round_trips.counted_mints >= 20`) | Guaranteed by `MIN_QUALIFYING_BUY_LAMPORTS = 12_000_000n` + 24-mint probe pace |
| Max drawdown (`max_drawdown`) | `<= 0.50` (`50%`) | Target `<= 0.30` (reference is `0.080`) |
| Guardrails overall (`constraints.compliant`) | `true` | Required to rank above non-compliant entries |
| Entrypoint & shim hygiene | `main.ts < 2,000` bytes; `vendor/makefun-bot.ts` SHA-256 `4e243d4a...ebbf08`; erasable TS, zero deps; clean `git status` | No `out/`, no `pump-sweep/`, no kit baselines copied |
| Pre-submit check (`makefun check`) | Exits `0` | Verifies `LICENSE`, `main.ts`, size caps, `repo_readme`, and transcript gate |

---

## 6. Risks and Fallbacks

| Risk | Mechanism & Impact | Prevention | Concrete Fallback |
|---|---|---|---|
| **Overfitting the dev window** | The dev dataset is one 24h sample; chasing a noisy single-parameter peak can lose money on the unseen 6h final window (as seen in the Dec 21 `-0.075 SOL` final result). | Restrict sweeps to at most 3 principled single-parameter hypotheses across `<= 2` rounds; require improvement across 4 `FAIL_KEYS`, `2x` fees, `exTop3 > 0`, and 6-hour sub-slices (plus optional `--stress`). | Reject any fragile spike and ship the reference parameterisation (`DEFAULT_PARAMS` in Section 3). |
| **Failed transactions (`failed_tx_bps = 200`) eating cash or stranding sells** | 2% of transactions fail, burning `105,000` lamports (`0.000105 SOL`) each; a failed stop-loss sell leaves exposure open on a rugging curve. | Avoid dust churning (min reserve `>= 14–22 SOL` for entries; probes capped at 24 mints); flag any failed/rejected sell in `batch.fills` with `pendingExit = true` and auto-retry on the next batch at `emergencyExitSlippageBps = 7500`. | Raise `failBuyCooldownSlots` (`15 -> 30`) and keep `txFeeReserveSol >= 0.05` so failed txs never starve exit fees. |
| **`insufficient_cash` rejections** | Spending right up to `state.cash` leaves no cash for exit tx fees or rejects later orders in the same batch. | Initialize `availCash = state.freeCashLamports()` per batch, decrement for every queued buy (`spend + txFee`) and sell (`txFee`), and hold `txFeeReserveSol = 0.05` (`50_000_000n`) strictly off-limits for buys. | Increase `txFeeReserveSol` to `0.15 SOL` (`150_000_000n`) and reduce `maxSingleBuyEquityBps` (`1000 -> 800`). |
| **5-position cap starving entries or guardrail probes** | Holding 5 slow/stagnant coins blocks new breakouts or prevents completing 20 qualifying mints inside a 6-hour final window. | Evict stagnant positions (`stagnationSlots = 160` if `unrealizedRet < 12%`) and cap hold duration (`maxHoldSlots`); rank candidates by composite flow-breadth score; reserve `1` slot for guardrail probes once `elapsed >= 2000` whenever behind the 24-mint schedule. | Revert `maxHoldSlots` to `400` and keep `stagnationSlots = 160` so slot turnover stays fast. |
| **A swept variant breaks a guardrail** | Dropping below `20` qualifying mints/round trips (`>= 0.01 SOL`) or exceeding `max_drawdown = 0.50` ranks the entry below every compliant bot. | Assert `compliant === true` (with `qualMints >= 24`, `dd <= 0.30`) in both `sweep.ts` and `--slices` before considering any variant, and re-verify in real Docker `grade-local`. | **Immediately fall back to the reference parameterisation** (`maxHoldSlots = 400`, `maxPyramids = 1`, `minEntryReserveSol = 22`, etc.). |
| **10-hour deadline window proves too short** | Docker build/grading issues, slow `--stress` runs, or debugging delays could threaten the `2026-12-25T12:55:00Z` cutoff. | Timebox: skip `--stress` and Sweep Round 2 first; if under 2 hours remain before deadline, skip Sweep Round 1 too. | **Ship the fresh implementation with the verified reference parameterisation and zero sweep**, completing the two consecutive `grade-local` determinism runs, git commit, and `makefun check` well before `12:55:00Z`. |
