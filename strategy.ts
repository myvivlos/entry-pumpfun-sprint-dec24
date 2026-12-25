import type {
  Batch,
  Bot,
  BotState,
  Curve,
  OrderInput,
  Pubkey,
} from './vendor/makefun-bot.ts';

export interface Params {
  fastWindowSlots: number;
  medWindowSlots: number;
  sellWindowSlots: number;

  minEntryReserveSol: number;
  maxEntryReserveSol: number;
  minAgeSlots: number;
  maxAgeSlots: number;
  minNetInflowFast: number;
  minBuyRatioFast: number;
  minDistinctBuyersFast: number;
  minTotalBuyers: number;
  maxTopBuyerShare: number;
  maxAvgBuySol: number;
  minPriceChangeFast: number;
  maxPriceChangeFast: number;
  minInflowAccel: number;
  maxEntryDdFromPeak: number;
  maxRecentSingleSellSol: number;
  maxRecentSellReserveFrac: number;
  maxRecentSellVolSol: number;

  targetEntrySol: number;
  maxSingleBuyEquityBps: number;
  entryMaxSlippageBps: number;
  maxPyramids: number;
  pyramidCooldownSlots: number;
  pyramidMinGainPct: number;
  pyramidMaxPullbackFromPeak: number;
  pyramidMinNetInflowFast: number;
  pyramidMinBuyersFast: number;
  maxMintAllocBps: number;
  minPyramidSol: number;

  stopLossPct: number;
  trailArmPct: number;
  trailDropPct: number;
  tightTrailArmPct: number;
  tightTrailDropPct: number;
  maxHoldSlots: number;
  stagnationSlots: number;
  stagnationKeepGainPct: number;
  exitMaxSlippageBps: number;
  emergencyExitSlippageBps: number;

  txFeeReserveSol: number;
  ddSoftThrottle: number;
  ddHardStop: number;
  winCooldownSlots: number;
  lossCooldownSlots: number;
  failBuyCooldownSlots: number;

  probeTargetMints: number;
  probeStartSlots: number;
  probeStepSlots: number;
  probeHoldSlots: number;
  probeMinReserveSol: number;
  probeMinAgeSlots: number;
  probeStopLossPct: number;
  probeTakeProfitPct: number;
}

export const DEFAULT_PARAMS: Params = {
  fastWindowSlots: 25,
  medWindowSlots: 75,
  sellWindowSlots: 12,

  minEntryReserveSol: 22,
  maxEntryReserveSol: 60,
  minAgeSlots: 25,
  maxAgeSlots: 0,
  minNetInflowFast: 5.0,
  minBuyRatioFast: 0.56,
  minDistinctBuyersFast: 12,
  minTotalBuyers: 70,
  maxTopBuyerShare: 0.22,
  maxAvgBuySol: 1.0,
  minPriceChangeFast: 0.03,
  maxPriceChangeFast: 0.55,
  minInflowAccel: 0.0,
  maxEntryDdFromPeak: 0.25,
  maxRecentSingleSellSol: 1.8,
  maxRecentSellReserveFrac: 0.12,
  maxRecentSellVolSol: 4.5,

  targetEntrySol: 0.8,
  maxSingleBuyEquityBps: 1000,
  entryMaxSlippageBps: 700,
  maxPyramids: 1,
  pyramidCooldownSlots: 12,
  pyramidMinGainPct: 0.12,
  pyramidMaxPullbackFromPeak: 0.12,
  pyramidMinNetInflowFast: 1.5,
  pyramidMinBuyersFast: 5,
  maxMintAllocBps: 2200,
  minPyramidSol: 0.025,

  stopLossPct: 0.26,
  trailArmPct: 0.20,
  trailDropPct: 0.20,
  tightTrailArmPct: 0.65,
  tightTrailDropPct: 0.10,
  maxHoldSlots: 400,
  stagnationSlots: 160,
  stagnationKeepGainPct: 0.12,
  exitMaxSlippageBps: 3500,
  emergencyExitSlippageBps: 7500,

  txFeeReserveSol: 0.05,
  ddSoftThrottle: 0.22,
  ddHardStop: 0.35,
  winCooldownSlots: 60,
  lossCooldownSlots: 250,
  failBuyCooldownSlots: 15,

  probeTargetMints: 24,
  probeStartSlots: 2000,
  probeStepSlots: 1000,
  probeHoldSlots: 8,
  probeMinReserveSol: 2.5,
  probeMinAgeSlots: 15,
  probeStopLossPct: 0.06,
  probeTakeProfitPct: 0.08,
};

interface TapeEntry {
  slot: number;
  sol: number;
  isBuy: boolean;
  user: Pubkey;
  price: number;
  realSol: number;
}

interface MintBook {
  createdSlot: number;
  creator: Pubkey | null;
  complete: boolean;
  lastSlot: number;
  tape: TapeEntry[];
  cursor: number;
  allBuyers: Set<Pubkey>;
  peakPrice: number;
  protoBps: bigint;
  creatorBps: bigint;
}

interface MintFeatures {
  realSol: number;
  markPrice: number;
  ageSlots: number;
  buySolFast: number;
  sellSolFast: number;
  netSolFast: number;
  buyRatioFast: number;
  distinctBuyersFast: number;
  avgBuySolFast: number;
  topBuyerShareFast: number;
  maxSingleSellFast: number;
  creatorDumping: boolean;
  inflowAccel: number;
  priceChangeFast: number;
  drawdownFromPeak: number;
  sellSolRecent: number;
  totalDistinctBuyers: number;
}

interface PosMeta {
  entrySlot: number;
  lastBuySlot: number;
  peakPrice: number;
  peakGainPct: number;
  pyramidCount: number;
  isProbe: boolean;
  pendingExit: boolean;
  boughtLamports: bigint;
  lastNewHighSlot: number;
}

const BPS = 10_000n;
const MIN_QUALIFYING_BUY_LAMPORTS = 12_000_000n;
const ROUND_TRIP_THRESHOLD_LAMPORTS = 10_000_000n;

function cmpMint(a: Pubkey, b: Pubkey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function ceilDiv(a: bigint, b: bigint): bigint {
  if (a <= 0n) return 0n;
  return (a + b - 1n) / b;
}

function solToLamports(sol: number): bigint {
  return BigInt(Math.round(sol * 1e9));
}

function minBig(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}

function curveMarkPrice(curve: Curve): number {
  if (curve.virtual_token_reserves <= 0n) return 0;
  return Number(curve.virtual_quote_reserves) / Number(curve.virtual_token_reserves);
}

/** Net SOL received after curve fees and exit tx fee, floored at 0n. */
function quoteNetSellLamports(
  tokens: bigint,
  curve: Curve,
  protoBps: bigint,
  creatorBps: bigint,
  txFee: bigint,
): bigint {
  if (tokens <= 0n) return 0n;
  const denom = curve.virtual_token_reserves + tokens;
  if (denom <= 0n) return 0n;
  const rawQ = (tokens * curve.virtual_quote_reserves) / denom;
  const q = rawQ > curve.real_quote_reserves ? curve.real_quote_reserves : rawQ;
  if (q <= 0n) return 0n;
  const net = q - ceilDiv(q * protoBps, BPS) - ceilDiv(q * creatorBps, BPS) - txFee;
  return net > 0n ? net : 0n;
}

/** Compute rolling-window and lifetime features for a mint at the current slot. */
function computeFeatures(
  book: MintBook,
  curve: Curve,
  slot: number,
  p: Params,
): MintFeatures {
  const wFast = p.fastWindowSlots;
  const wSell = p.sellWindowSlots;
  const realSol = Number(curve.real_quote_reserves) / 1e9;
  const markPrice = curveMarkPrice(curve);
  const ageSlots = slot - book.createdSlot;

  let buySolFast = 0;
  let sellSolFast = 0;
  let buyTradesFast = 0;
  let maxSingleSellFast = 0;
  let creatorSellFast = 0;
  let buySolPrev = 0;
  let sellSolPrev = 0;
  let sellSolRecent = 0;
  let lastPreFastPrice = 0;
  let firstFastPrice = 0;
  const buyerVolumes = new Map<Pubkey, number>();

  for (let i = book.cursor; i < book.tape.length; i++) {
    const ev = book.tape[i]!;
    const dt = slot - ev.slot;
    if (dt < 0) continue;

    if (dt <= wSell && !ev.isBuy) {
      sellSolRecent += ev.sol;
    }

    if (dt <= wFast) {
      if (firstFastPrice === 0 && ev.price > 0) firstFastPrice = ev.price;
      if (ev.isBuy) {
        buySolFast += ev.sol;
        buyTradesFast += 1;
        buyerVolumes.set(ev.user, (buyerVolumes.get(ev.user) ?? 0) + ev.sol);
      } else {
        sellSolFast += ev.sol;
        if (ev.sol > maxSingleSellFast) maxSingleSellFast = ev.sol;
        if (book.creator !== null && ev.user === book.creator) creatorSellFast += ev.sol;
      }
    } else if (dt <= 2 * wFast) {
      if (ev.isBuy) buySolPrev += ev.sol;
      else sellSolPrev += ev.sol;
      if (ev.price > 0) lastPreFastPrice = ev.price;
    }
  }

  let maxBuyerSolFast = 0;
  for (const vol of buyerVolumes.values()) {
    if (vol > maxBuyerSolFast) maxBuyerSolFast = vol;
  }

  const netSolFast = buySolFast - sellSolFast;
  const netSolPrevFast = buySolPrev - sellSolPrev;
  const refFast = lastPreFastPrice > 0 ? lastPreFastPrice : firstFastPrice > 0 ? firstFastPrice : markPrice;

  return {
    realSol,
    markPrice,
    ageSlots,
    buySolFast,
    sellSolFast,
    netSolFast,
    buyRatioFast: buySolFast / (buySolFast + sellSolFast + 1e-9),
    distinctBuyersFast: buyerVolumes.size,
    avgBuySolFast: buyTradesFast > 0 ? buySolFast / buyTradesFast : 0,
    topBuyerShareFast: buySolFast > 0 ? maxBuyerSolFast / buySolFast : 1,
    maxSingleSellFast,
    creatorDumping: creatorSellFast >= 0.5,
    inflowAccel: netSolFast - netSolPrevFast,
    priceChangeFast: refFast > 0 ? markPrice / refFast - 1 : 0,
    drawdownFromPeak: book.peakPrice > 0 ? Math.max(0, 1 - markPrice / book.peakPrice) : 0,
    sellSolRecent,
    totalDistinctBuyers: book.allBuyers.size,
  };
}

/** Build an isolated, deterministic replay strategy instance from the given parameters. */
export function createStrategy(params: Params = DEFAULT_PARAMS): Bot {
  const p: Params = { ...params };
  const retainSlots = Math.max(p.medWindowSlots, 2 * p.fastWindowSlots, p.sellWindowSlots) + 5;

  const books = new Map<Pubkey, MintBook>();
  const posMeta = new Map<Pubkey, PosMeta>();
  const cooldownUntilSlot = new Map<Pubkey, number>();
  const openTripBought = new Map<Pubkey, bigint>();
  const openTripFlow = new Map<Pubkey, bigint>();
  const qualifyingMints = new Set<Pubkey>();
  const pendingProbeMints = new Set<Pubkey>();

  let firstSlot: number | null = null;
  let peakEquity = 0n;
  let defaultProtoBps = 95n;
  let defaultCreatorBps = 30n;
  let txFee = 105_000n;

  function ensureBook(mint: Pubkey, slot: number): MintBook {
    let book = books.get(mint);
    if (book === undefined) {
      book = {
        createdSlot: slot,
        creator: null,
        complete: false,
        lastSlot: slot,
        tape: [],
        cursor: 0,
        allBuyers: new Set<Pubkey>(),
        peakPrice: 0,
        protoBps: defaultProtoBps,
        creatorBps: defaultCreatorBps,
      };
      books.set(mint, book);
    }
    return book;
  }

  function pruneBook(book: MintBook, slot: number): void {
    while (book.cursor < book.tape.length && slot - book.tape[book.cursor]!.slot > retainSlots) {
      book.cursor += 1;
    }
    if (book.cursor > 64 && book.cursor * 2 >= book.tape.length) {
      book.tape = book.tape.slice(book.cursor);
      book.cursor = 0;
    }
  }

  return {
    onHello(state: BotState): void {
      peakEquity = BigInt(state.hello.capital.lamports);
      defaultProtoBps = BigInt(state.hello.fees.protocol_bps_fallback);
      defaultCreatorBps = BigInt(state.hello.fees.creator_bps_fallback);
      txFee = state.txFeeLamports();
    },

    onBatch(state: BotState, batch: Batch): OrderInput[] {
      const slot = batch.slot;
      if (firstSlot === null) firstSlot = slot;
      if (peakEquity === 0n) peakEquity = BigInt(state.hello.capital.lamports);

      // 1. Reconcile fills and confirmed round-trip accounting.
      for (const f of batch.fills) {
        const fee = BigInt(f.tx_fee_lamports);
        const quote = BigInt(f.quote_lamports);

        if (f.status === 'filled') {
          if (f.side === 'buy') {
            openTripBought.set(f.mint, (openTripBought.get(f.mint) ?? 0n) + quote);
            openTripFlow.set(f.mint, (openTripFlow.get(f.mint) ?? 0n) - (quote + fee));

            const wasProbe = pendingProbeMints.delete(f.mint);
            const existing = posMeta.get(f.mint);
            if (existing !== undefined) {
              existing.lastBuySlot = slot;
              existing.pyramidCount += 1;
              existing.boughtLamports += quote;
            } else {
              const c = state.curves.get(f.mint);
              const mark = c !== undefined ? curveMarkPrice(c) : 0;
              posMeta.set(f.mint, {
                entrySlot: slot,
                lastBuySlot: slot,
                peakPrice: mark,
                peakGainPct: 0,
                pyramidCount: 0,
                isProbe: wasProbe,
                pendingExit: false,
                boughtLamports: quote,
                lastNewHighSlot: slot,
              });
            }
          } else {
            openTripFlow.set(f.mint, (openTripFlow.get(f.mint) ?? 0n) + (quote - fee));
            if (!state.positions.has(f.mint)) {
              const bought = openTripBought.get(f.mint) ?? 0n;
              if (bought >= ROUND_TRIP_THRESHOLD_LAMPORTS) {
                qualifyingMints.add(f.mint);
              }
              const netFlow = openTripFlow.get(f.mint) ?? 0n;
              cooldownUntilSlot.set(
                f.mint,
                slot + (netFlow > 0n ? p.winCooldownSlots : p.lossCooldownSlots),
              );
              openTripBought.delete(f.mint);
              openTripFlow.delete(f.mint);
              posMeta.delete(f.mint);
              pendingProbeMints.delete(f.mint);
            }
          }
        } else {
          if (f.status === 'failed') {
            openTripFlow.set(f.mint, (openTripFlow.get(f.mint) ?? 0n) - fee);
          }
          if (f.side === 'buy') {
            pendingProbeMints.delete(f.mint);
            cooldownUntilSlot.set(f.mint, slot + p.failBuyCooldownSlots);
          } else if (state.positions.has(f.mint)) {
            const pm = posMeta.get(f.mint);
            if (pm !== undefined) pm.pendingExit = true;
          }
        }
      }

      for (const mint of posMeta.keys()) {
        if (!state.positions.has(mint)) posMeta.delete(mint);
      }

      // 2. Ingest chain events in batch order.
      const activeMints = new Set<Pubkey>();
      for (const e of batch.events) {
        if (e.event === 'CreateEvent') {
          const book = ensureBook(e.mint, e.slot);
          book.createdSlot = e.slot;
          book.creator = e.creator;
          book.lastSlot = e.slot;
          const vt = Number(BigInt(e.virtual_token_reserves));
          const p0 = vt > 0 ? Number(BigInt(e.virtual_quote_reserves)) / vt : 0;
          if (p0 > book.peakPrice) book.peakPrice = p0;
        } else if (e.event === 'TradeEvent') {
          const book = ensureBook(e.mint, e.slot);
          book.lastSlot = e.slot;
          const sol = Number(BigInt(e.quote_amount)) / 1e9;
          const vt = Number(BigInt(e.virtual_token_reserves));
          const price = vt > 0 ? Number(BigInt(e.virtual_quote_reserves)) / vt : 0;
          const realSol = Number(BigInt(e.real_quote_reserves)) / 1e9;
          book.tape.push({ slot: e.slot, sol, isBuy: e.is_buy, user: e.user, price, realSol });
          if (e.is_buy) book.allBuyers.add(e.user);
          if (price > book.peakPrice) book.peakPrice = price;
          if (BigInt(e.fee_basis_points) > 0n) {
            book.protoBps = BigInt(e.fee_basis_points);
            book.creatorBps = BigInt(e.creator_fee_basis_points);
          }
          pruneBook(book, slot);
          activeMints.add(e.mint);
        } else {
          const book = ensureBook(e.mint, e.slot);
          book.complete = true;
          book.lastSlot = e.slot;
        }
      }

      // 3. Value portfolio and evaluate drawdown state.
      const pendingBuyMints = new Set<Pubkey>();
      const pendingSellMints = new Set<Pubkey>();
      for (const pend of state.pending.values()) {
        if (pend.order.side === 'buy') pendingBuyMints.add(pend.order.mint);
        else pendingSellMints.add(pend.order.mint);
      }

      const holdingNets = new Map<Pubkey, bigint>();
      let equity = state.cash;
      for (const [mint, pos] of state.positions) {
        const curve = state.curves.get(mint);
        const book = books.get(mint);
        const net =
          curve !== undefined
            ? quoteNetSellLamports(
                pos.token_amount,
                curve,
                book?.protoBps ?? defaultProtoBps,
                book?.creatorBps ?? defaultCreatorBps,
                txFee,
              )
            : 0n;
        holdingNets.set(mint, net);
        equity += net;
      }

      if (equity > peakEquity) peakEquity = equity;
      const currentDd = peakEquity > 0n ? Number(peakEquity - equity) / Number(peakEquity) : 0;
      const ddSoft = currentDd >= p.ddSoftThrottle;
      const ddHard = currentDd >= p.ddHardStop;

      // 4. Build priority-ordered batch orders within caps and cash reserves.
      const orders: OrderInput[] = [];
      const maxBatch = state.hello.caps.max_orders_per_batch;
      const feeReserve = solToLamports(p.txFeeReserveSol);
      let availCash = state.freeCashLamports();
      const queuedBuyMints = new Set<Pubkey>();
      const queuedSellMints = new Set<Pubkey>();

      const heldMintsSorted = [...state.positions.keys()].sort(cmpMint);

      // Priority 1: Exits & failed/rejected exit retries.
      for (const mint of heldMintsSorted) {
        if (orders.length >= maxBatch) break;
        const pos = state.positions.get(mint)!;
        const curve = state.curves.get(mint);
        if (curve === undefined || curve.complete || pendingSellMints.has(mint)) continue;

        const markPrice = curveMarkPrice(curve);
        let pm = posMeta.get(mint);
        if (pm === undefined) {
          pm = {
            entrySlot: slot,
            lastBuySlot: slot,
            peakPrice: markPrice,
            peakGainPct: 0,
            pyramidCount: 0,
            isProbe: false,
            pendingExit: false,
            boughtLamports: pos.cost_lamports,
            lastNewHighSlot: slot,
          };
          posMeta.set(mint, pm);
        }

        const net = holdingNets.get(mint) ?? 0n;
        const unrealizedRet =
          pos.cost_lamports > 0n ? Number(net - pos.cost_lamports) / Number(pos.cost_lamports) : 0;

        if (markPrice > pm.peakPrice) {
          pm.peakPrice = markPrice;
          pm.lastNewHighSlot = slot;
        }
        if (unrealizedRet > pm.peakGainPct) pm.peakGainPct = unrealizedRet;

        const ddFromHigh = pm.peakPrice > 0 ? Math.max(0, 1 - markPrice / pm.peakPrice) : 0;
        const holdSlots = slot - pm.entrySlot;

        const effStop = ddHard ? Math.min(p.stopLossPct, 0.14) : p.stopLossPct;
        const effTrailArm = ddHard ? Math.min(p.trailArmPct, 0.15) : p.trailArmPct;
        const effTrailDrop =
          pm.peakGainPct >= p.tightTrailArmPct
            ? p.tightTrailDropPct
            : ddHard
              ? Math.min(p.trailDropPct, 0.10)
              : p.trailDropPct;
        const effMaxHold = ddHard ? Math.min(p.maxHoldSlots, 400) : p.maxHoldSlots;

        const shouldExit =
          pm.pendingExit ||
          (pm.isProbe &&
            (holdSlots >= p.probeHoldSlots ||
              unrealizedRet <= -p.probeStopLossPct ||
              unrealizedRet >= p.probeTakeProfitPct)) ||
          unrealizedRet <= -effStop ||
          (pm.peakGainPct >= effTrailArm && ddFromHigh >= effTrailDrop) ||
          holdSlots >= effMaxHold ||
          (slot - pm.lastNewHighSlot >= p.stagnationSlots &&
            unrealizedRet < p.stagnationKeepGainPct);

        if (shouldExit && availCash >= txFee) {
          orders.push({
            side: 'sell',
            mint,
            token_amount: pos.token_amount,
            max_slippage_bps: pm.pendingExit ? p.emergencyExitSlippageBps : p.exitMaxSlippageBps,
          });
          availCash -= txFee;
          queuedSellMints.add(mint);
        }
      }

      // Compute guardrail probe progress.
      const openMintsForQual = new Set<Pubkey>([...state.positions.keys(), ...pendingBuyMints]);
      let openQualifying = 0;
      for (const mint of openMintsForQual) {
        if (qualifyingMints.has(mint)) continue;
        if ((openTripBought.get(mint) ?? 0n) >= ROUND_TRIP_THRESHOLD_LAMPORTS || pendingProbeMints.has(mint)) {
          openQualifying += 1;
        }
      }

      const elapsed = slot - firstSlot;
      const maxPos = state.hello.caps.max_open_positions;
      const expectedQualified =
        elapsed >= p.probeStartSlots
          ? Math.min(p.probeTargetMints, Math.floor((elapsed - p.probeStartSlots) / p.probeStepSlots) + 1)
          : 0;
      const behindProbes = qualifyingMints.size + openQualifying < expectedQualified;
      const reserveSlotForProbe =
        elapsed >= p.probeStartSlots && qualifyingMints.size + openQualifying < p.probeTargetMints;
      const effectiveMaxPos = reserveSlotForProbe ? Math.max(1, maxPos - 1) : maxPos;

      let committed = state.committedPositionCount() + queuedBuyMints.size;
      const activeSorted = [...activeMints].sort(cmpMint);

      // Priority 2: Elapsed-slot guardrail probes.
      if (behindProbes && orders.length < maxBatch && committed < maxPos && currentDd < 0.42) {
        const deployable = availCash - feeReserve - txFee;
        if (deployable >= MIN_QUALIFYING_BUY_LAMPORTS) {
          let bestMint: Pubkey | null = null;
          let bestBuyers = -1;

          for (const mint of activeSorted) {
            if (qualifyingMints.has(mint)) continue;
            if ((cooldownUntilSlot.get(mint) ?? 0) > slot) continue;
            if (
              state.positions.has(mint) ||
              pendingBuyMints.has(mint) ||
              pendingSellMints.has(mint) ||
              queuedBuyMints.has(mint) ||
              queuedSellMints.has(mint)
            ) {
              continue;
            }
            const book = books.get(mint);
            const curve = state.curves.get(mint);
            if (book === undefined || book.complete || curve === undefined || curve.complete) continue;

            const safeCap = (state.maxBuyLamports(mint) * 98n) / 100n;
            if (safeCap < MIN_QUALIFYING_BUY_LAMPORTS) continue;

            const f = computeFeatures(book, curve, slot, p);
            if (f.realSol < p.probeMinReserveSol || f.ageSlots < p.probeMinAgeSlots || f.netSolFast < 0) {
              continue;
            }
            if (f.distinctBuyersFast > bestBuyers) {
              bestBuyers = f.distinctBuyersFast;
              bestMint = mint;
            }
          }

          if (bestMint !== null) {
            orders.push({
              side: 'buy',
              mint: bestMint,
              quote_lamports: MIN_QUALIFYING_BUY_LAMPORTS,
              max_slippage_bps: p.entryMaxSlippageBps,
            });
            pendingProbeMints.add(bestMint);
            queuedBuyMints.add(bestMint);
            availCash -= MIN_QUALIFYING_BUY_LAMPORTS + txFee;
            committed += 1;
          }
        }
      }

      // Priority 3: One-stage pyramiding on confirmed winners.
      if (!ddHard && !ddSoft && orders.length < maxBatch) {
        const minPyr = solToLamports(p.minPyramidSol);
        const minAdd = minPyr > MIN_QUALIFYING_BUY_LAMPORTS ? minPyr : MIN_QUALIFYING_BUY_LAMPORTS;

        for (const mint of heldMintsSorted) {
          if (orders.length >= maxBatch) break;
          const pm = posMeta.get(mint);
          if (pm === undefined || pm.isProbe || pm.pendingExit) continue;
          if (
            pendingBuyMints.has(mint) ||
            pendingSellMints.has(mint) ||
            queuedBuyMints.has(mint) ||
            queuedSellMints.has(mint)
          ) {
            continue;
          }
          if (pm.pyramidCount >= p.maxPyramids || slot - pm.lastBuySlot < p.pyramidCooldownSlots) {
            continue;
          }

          const pos = state.positions.get(mint)!;
          const curve = state.curves.get(mint);
          const book = books.get(mint);
          if (curve === undefined || curve.complete || book === undefined || book.complete) continue;

          const net = holdingNets.get(mint) ?? 0n;
          const unrealizedRet =
            pos.cost_lamports > 0n ? Number(net - pos.cost_lamports) / Number(pos.cost_lamports) : 0;
          const markPrice = curveMarkPrice(curve);
          const ddFromHigh = pm.peakPrice > 0 ? Math.max(0, 1 - markPrice / pm.peakPrice) : 0;
          if (unrealizedRet < p.pyramidMinGainPct || ddFromHigh > p.pyramidMaxPullbackFromPeak) {
            continue;
          }

          const f = computeFeatures(book, curve, slot, p);
          if (
            f.netSolFast < p.pyramidMinNetInflowFast ||
            f.distinctBuyersFast < p.pyramidMinBuyersFast ||
            f.maxSingleSellFast > p.maxRecentSingleSellSol ||
            f.creatorDumping
          ) {
            continue;
          }

          const maxMintAlloc = (equity * BigInt(p.maxMintAllocBps)) / BPS;
          const remainingBudget = maxMintAlloc - pos.cost_lamports;
          const safeCap = (state.maxBuyLamports(mint) * 98n) / 100n;
          const deployable = availCash - feeReserve - txFee;
          const addSpend = minBig(remainingBudget, minBig(safeCap, deployable));

          if (addSpend >= minAdd) {
            orders.push({
              side: 'buy',
              mint,
              quote_lamports: addSpend,
              max_slippage_bps: p.entryMaxSlippageBps,
            });
            queuedBuyMints.add(mint);
            availCash -= addSpend + txFee;
          }
        }
      }

      // Priority 4: Ranked new strategy entries.
      if (!ddHard && orders.length < maxBatch && committed < effectiveMaxPos) {
        const candidates: { mint: Pubkey; score: number }[] = [];

        for (const mint of activeSorted) {
          if ((cooldownUntilSlot.get(mint) ?? 0) > slot) continue;
          if (
            state.positions.has(mint) ||
            pendingBuyMints.has(mint) ||
            pendingSellMints.has(mint) ||
            queuedBuyMints.has(mint) ||
            queuedSellMints.has(mint)
          ) {
            continue;
          }

          const book = books.get(mint);
          const curve = state.curves.get(mint);
          if (book === undefined || book.complete || curve === undefined || curve.complete) continue;

          const f = computeFeatures(book, curve, slot, p);
          if (f.realSol < p.minEntryReserveSol || f.realSol > p.maxEntryReserveSol) continue;
          if (f.ageSlots < p.minAgeSlots || (p.maxAgeSlots > 0 && f.ageSlots > p.maxAgeSlots)) continue;
          if (
            f.netSolFast < p.minNetInflowFast ||
            f.buyRatioFast < p.minBuyRatioFast ||
            f.distinctBuyersFast < p.minDistinctBuyersFast ||
            f.totalDistinctBuyers < p.minTotalBuyers
          ) {
            continue;
          }
          if (f.topBuyerShareFast > p.maxTopBuyerShare || f.avgBuySolFast > p.maxAvgBuySol) continue;
          if (
            f.priceChangeFast < p.minPriceChangeFast ||
            f.priceChangeFast > p.maxPriceChangeFast ||
            f.inflowAccel < p.minInflowAccel ||
            f.drawdownFromPeak > p.maxEntryDdFromPeak
          ) {
            continue;
          }
          if (
            f.maxSingleSellFast > p.maxRecentSingleSellSol ||
            f.maxSingleSellFast > p.maxRecentSellReserveFrac * f.realSol ||
            f.sellSolRecent > p.maxRecentSellVolSol ||
            f.creatorDumping
          ) {
            continue;
          }

          const score =
            (f.netSolFast / Math.max(f.realSol, 1)) * 40 +
            Math.min(f.distinctBuyersFast, 30) * 1.5 +
            Math.min(f.totalDistinctBuyers, 200) * 0.1 +
            Math.max(0, f.inflowAccel) * 2 -
            f.maxSingleSellFast * 3;
          candidates.push({ mint, score });
        }

        candidates.sort((a, b) => (b.score !== a.score ? b.score - a.score : cmpMint(a.mint, b.mint)));

        for (const c of candidates) {
          if (orders.length >= maxBatch || committed >= effectiveMaxPos) break;
          let target = solToLamports(p.targetEntrySol);
          let equityCap = (equity * BigInt(p.maxSingleBuyEquityBps)) / BPS;
          if (ddSoft) {
            target /= 2n;
            equityCap /= 2n;
          }
          const safeCap = (state.maxBuyLamports(c.mint) * 98n) / 100n;
          const deployable = availCash - feeReserve - txFee;
          const spend = minBig(target, minBig(equityCap, minBig(safeCap, deployable)));

          if (spend >= MIN_QUALIFYING_BUY_LAMPORTS) {
            orders.push({
              side: 'buy',
              mint: c.mint,
              quote_lamports: spend,
              max_slippage_bps: p.entryMaxSlippageBps,
            });
            queuedBuyMints.add(c.mint);
            availCash -= spend + txFee;
            committed += 1;
          }
        }
      }

      return orders;
    },
  };
}
