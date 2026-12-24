// Hyperliquid Wrapped 2026: reads a wallet's public fills and turns them into the
// figures engraved on the card. Everything here comes from the public info API.
// Nothing is estimated or filled in when the API has no answer.

const INFO_URL = "https://api.hyperliquid.xyz/info"
const PAGE_SIZE = 2000
const MAX_FILLS = 10000 // the API only serves a wallet's most recent 10,000 fills

export const YEAR = 2026
const YEAR_START = Date.UTC(YEAR, 0, 1)
const YEAR_END = Date.UTC(YEAR + 1, 0, 1)
const DAY_MS = 86_400_000

interface Fill {
  coin: string
  px: string
  sz: string
  side: "B" | "A"
  time: number
  dir: string
  closedPnl: string
  fee: string
  feeToken: string
  tid: number
}

export interface MarketShare {
  name: string
  volume: number
  share: number
  trades: number
}

export interface BestTrade {
  market: string
  pnl: number // closed profit on that fill, before its fee
  time: number
  side: "long" | "short"
  price: number // price it closed at
  move: number | null // price move captured, as a fraction of the entry
}

export interface WrappedStats {
  address: string
  from: number // time of the first fill counted
  to: number // time of the last fill counted
  truncated: boolean // true when the 10,000 fill limit cut the start of the year
  trades: number
  volume: number
  realizedPnl: number // closed profit minus trading fees, before funding
  fees: number
  markets: MarketShare[] // sorted by volume
  marketCount: number
  monthlyVolume: number[] // 12 entries
  weeklyVolume: number[] // 53 entries
  monthlyPnl: number[] // 12 entries, after trading fees
  bestTrade: BestTrade | null
  greenestDays: { day: number; pnl: number }[] // up to five, best first
  peakWindow: { start: number; share: number } // busiest six hours, viewer's local time
  weeklyTrades: number[] // 53 entries
  dailyTrades: number[] // one per day of the year
  dailyPnl: number[] // one per day of the year
  cumulativePnl: number[] // one per day of the year, up to the last counted day
  activeDays: number
  longestStreak: number
  bestDay: { day: number; pnl: number } | null // day index in the year
  hourly: number[] // 24 entries, viewer's local time
  busiestHour: number
  longShare: number | null // share of opening volume that was long, perps only
  daysInYear: number
}

export class WrappedError extends Error {
  constructor(
    message: string,
    public kind: "address" | "empty" | "network",
  ) {
    super(message)
  }
}

export function isAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value.trim())
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

async function info<T>(body: unknown, signal?: AbortSignal): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(INFO_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal,
      })
      if (res.ok) return (await res.json()) as T
      lastError = new Error(`Hyperliquid API answered ${res.status}`)
      // 429 and 5xx are worth another try, anything else is not
      if (res.status !== 429 && res.status < 500) break
    } catch (err) {
      if (signal?.aborted) throw err
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
  }
  throw new WrappedError(
    lastError instanceof Error ? lastError.message : "The Hyperliquid API did not answer.",
    "network",
  )
}

async function fetchFills(
  address: string,
  onProgress?: (count: number) => void,
  signal?: AbortSignal,
): Promise<Fill[]> {
  const seen = new Set<number>()
  const fills: Fill[] = []
  let startTime = YEAR_START
  const endTime = Math.min(Date.now(), YEAR_END - 1)

  // Pages come back oldest first, so walk forward from the newest fill seen.
  for (let page = 0; page < 12 && fills.length < MAX_FILLS; page++) {
    const batch = await info<Fill[]>(
      { type: "userFillsByTime", user: address, startTime, endTime, aggregateByTime: true },
      signal,
    )
    if (!Array.isArray(batch) || batch.length === 0) break
    let newest = startTime
    let added = 0
    for (const fill of batch) {
      if (fill.time > newest) newest = fill.time
      if (seen.has(fill.tid)) continue
      seen.add(fill.tid)
      fills.push(fill)
      added++
    }
    onProgress?.(fills.length)
    if (batch.length < PAGE_SIZE || added === 0 || newest >= endTime) break
    startTime = newest // inclusive on purpose: fills can share a millisecond, tid dedupes
  }

  return fills.filter((f) => f.time >= YEAR_START && f.time < YEAR_END).sort((a, b) => a.time - b.time)
}

interface SpotMeta {
  universe: { name: string; tokens: number[] }[]
  tokens: { name: string; index: number }[]
}

async function spotNames(signal?: AbortSignal): Promise<Map<string, string>> {
  const names = new Map<string, string>()
  try {
    const meta = await info<SpotMeta>({ type: "spotMeta" }, signal)
    const tokenName = new Map(meta.tokens.map((t) => [t.index, t.name]))
    for (const pair of meta.universe) {
      const base = tokenName.get(pair.tokens[0])
      if (base) names.set(pair.name, base)
    }
  } catch {
    // Without the lookup a spot pair keeps its raw id, which is still true.
  }
  return names
}

function displayName(coin: string, spot: Map<string, string>): string {
  if (coin.startsWith("@")) return spot.get(coin) ?? coin
  const slash = coin.indexOf("/")
  if (slash > 0) return coin.slice(0, slash)
  const colon = coin.indexOf(":")
  return colon >= 0 ? coin.slice(colon + 1) : coin
}

export function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS
}

export function dateOfDay(day: number): Date {
  return new Date(YEAR_START + day * DAY_MS)
}

export function computeStats(address: string, fills: Fill[], spot: Map<string, string>): WrappedStats {
  const days = daysInYear(YEAR)
  const dailyTrades = new Array<number>(days).fill(0)
  const dailyPnl = new Array<number>(days).fill(0)
  const monthlyVolume = new Array<number>(12).fill(0)
  const weeklyTrades = new Array<number>(53).fill(0)
  const weeklyVolume = new Array<number>(53).fill(0)
  const monthlyPnl = new Array<number>(12).fill(0)
  const marketTrades = new Map<string, number>()
  let bestTrade: BestTrade | null = null
  const hourly = new Array<number>(24).fill(0)
  const byMarket = new Map<string, number>()

  let volume = 0
  let closed = 0
  let fees = 0
  let openLong = 0
  let openShort = 0

  for (const fill of fills) {
    const notional = Number(fill.px) * Number(fill.sz)
    const pnl = Number(fill.closedPnl) || 0
    const fee = fill.feeToken === "USDC" ? Number(fill.fee) || 0 : 0
    const day = Math.min(days - 1, Math.floor((fill.time - YEAR_START) / DAY_MS))
    const date = new Date(fill.time)

    volume += notional
    closed += pnl
    fees += fee
    dailyTrades[day] += 1
    dailyPnl[day] += pnl - fee
    monthlyVolume[date.getUTCMonth()] += notional
    weeklyTrades[Math.min(52, Math.floor(day / 7))] += 1
    weeklyVolume[Math.min(52, Math.floor(day / 7))] += notional
    monthlyPnl[date.getUTCMonth()] += pnl - fee
    hourly[date.getHours()] += 1

    const name = displayName(fill.coin, spot)
    byMarket.set(name, (byMarket.get(name) ?? 0) + notional)
    marketTrades.set(name, (marketTrades.get(name) ?? 0) + 1)

    if (pnl > 0 && (!bestTrade || pnl > bestTrade.pnl) && (fill.dir === "Close Long" || fill.dir === "Close Short")) {
      // what went in: the exit less the profit for a long, plus it for a short
      const long = fill.dir === "Close Long"
      const entry = long ? notional - pnl : notional + pnl
      bestTrade = {
        market: name,
        pnl,
        time: fill.time,
        side: long ? "long" : "short",
        price: Number(fill.px),
        move: entry > 0 ? pnl / entry : null,
      }
    }

    if (fill.dir === "Open Long" || fill.dir === "Short > Long") openLong += notional
    else if (fill.dir === "Open Short" || fill.dir === "Long > Short") openShort += notional
  }

  const lastDay = fills.length ? Math.floor((fills[fills.length - 1].time - YEAR_START) / DAY_MS) : 0
  const cumulativePnl: number[] = []
  let running = 0
  for (let d = 0; d <= Math.min(days - 1, lastDay); d++) {
    running += dailyPnl[d]
    cumulativePnl.push(running)
  }

  let activeDays = 0
  let longestStreak = 0
  let streak = 0
  let bestDay: WrappedStats["bestDay"] = null
  for (let d = 0; d < days; d++) {
    if (dailyTrades[d] > 0) {
      activeDays++
      streak++
      if (streak > longestStreak) longestStreak = streak
      if (dailyPnl[d] > 0 && (!bestDay || dailyPnl[d] > bestDay.pnl)) bestDay = { day: d, pnl: dailyPnl[d] }
    } else {
      streak = 0
    }
  }

  const markets = [...byMarket.entries()]
    .map(([name, v]) => ({ name, volume: v, share: volume > 0 ? v / volume : 0, trades: marketTrades.get(name) ?? 0 }))
    .sort((a, b) => b.volume - a.volume)

  let busiestHour = 0
  for (let h = 1; h < 24; h++) if (hourly[h] > hourly[busiestHour]) busiestHour = h

  const greenestDays = dailyPnl
    .map((pnl, day) => ({ day, pnl }))
    .filter((d) => d.pnl > 0)
    .sort((a, b) => b.pnl - a.pnl)
    .slice(0, 5)

  // the six hours in a row that hold the most trades
  let peakWindow = { start: 0, share: 0 }
  for (let start = 0; start < 24; start++) {
    let count = 0
    for (let k = 0; k < 6; k++) count += hourly[(start + k) % 24]
    const share = fills.length ? count / fills.length : 0
    if (share > peakWindow.share) peakWindow = { start, share }
  }

  const opened = openLong + openShort
  const first = fills[0]?.time ?? YEAR_START
  return {
    address,
    from: first,
    to: fills[fills.length - 1]?.time ?? first,
    // If the limit was hit and the first fill we could read is well into the
    // year, earlier fills exist that the API no longer serves.
    truncated: fills.length >= MAX_FILLS && first - YEAR_START > DAY_MS,
    trades: fills.length,
    volume,
    realizedPnl: closed - fees,
    fees,
    markets,
    marketCount: markets.length,
    monthlyVolume,
    weeklyVolume,
    monthlyPnl,
    bestTrade,
    greenestDays,
    peakWindow,
    weeklyTrades,
    dailyTrades,
    dailyPnl,
    cumulativePnl,
    activeDays,
    longestStreak,
    bestDay,
    hourly,
    busiestHour,
    longShare: opened > 0 ? openLong / opened : null,
    daysInYear: days,
  }
}

export async function loadWrapped(
  rawAddress: string,
  onProgress?: (count: number) => void,
  signal?: AbortSignal,
): Promise<WrappedStats> {
  const address = rawAddress.trim().toLowerCase()
  if (!isAddress(address)) throw new WrappedError("That is not a wallet address.", "address")
  const [fills, spot] = await Promise.all([fetchFills(address, onProgress, signal), spotNames(signal)])
  if (fills.length === 0) throw new WrappedError(`No fills found for this wallet in ${YEAR}.`, "empty")
  return computeStats(address, fills, spot)
}

// ---------------------------------------------------------------------------
// Finish: the metal the card is cut from, set by the year's volume.

export type FinishId = "graphite" | "deepgreen" | "obsidian" | "mint"

export interface Finish {
  id: FinishId
  name: string
  tint: string // colour of the clear plate
  ink: string // main inlay
  inkSoft: string // second inlay
  etch: string // colour of the frosted floor where the metal is engraved
  roughness: number
  brush: number
  clear: number // how solid the see-through body is, 0..1
  floor: number // volume needed, in dollars
}

export const FINISHES: Finish[] = [
  { id: "graphite", name: "Graphite", tint: "#596164", ink: "#EAFBF7", inkSoft: "#97FCE4", etch: "#C4CFD2", roughness: 0.42, brush: 1, clear: 0.20, floor: 0 },
  { id: "deepgreen", name: "Deep green", tint: "#0E5A4C", ink: "#EAFBF7", inkSoft: "#97FCE4", etch: "#50D2C1", roughness: 0.34, brush: 0.9, clear: 0.30, floor: 100_000 },
  { id: "obsidian", name: "Obsidian", tint: "#3A4447", ink: "#EAFBF7", inkSoft: "#97FCE4", etch: "#AEBABD", roughness: 0.12, brush: 0.15, clear: 0.38, floor: 1_000_000 },
  { id: "mint", name: "Mint", tint: "#8DEBD4", ink: "#EAFBF7", inkSoft: "#97FCE4", etch: "#8DEBD4", roughness: 0.24, brush: 0.6, clear: 0.26, floor: 10_000_000 },
]

export function finishFor(volume: number): Finish {
  let pick = FINISHES[0]
  for (const finish of FINISHES) if (volume >= finish.floor) pick = finish
  return pick
}

// ---------------------------------------------------------------------------
// Money, in dollars, the way the API reports it.

function trim(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1")
}

export function formatMoney(usd: number, signed = false): string {
  const value = Math.abs(usd)
  const sign = usd < 0 ? "−" : signed && usd > 0 ? "+" : ""
  if (value >= 1e9) return `${sign}$${trim(value / 1e9, 2)}B`
  if (value >= 1e6) return `${sign}$${trim(value / 1e6, 2)}M`
  if (value >= 1e4) return `${sign}$${trim(value / 1e3, 1)}K`
  return `${sign}$${Math.round(value).toLocaleString("en-US")}`
}

// ---------------------------------------------------------------------------
// Trader type: a name read straight off two real figures, when the wallet is
// busiest and which way it leans when it opens.

export interface TraderType {
  name: string
  reason: string
}

export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${hour % 24 < 12 ? "AM" : "PM"}`
}

export function traderType(stats: WrappedStats): TraderType {
  const mid = (stats.peakWindow.start + 3) % 24
  const time = mid < 6 ? "Midnight" : mid < 12 ? "Morning" : mid < 18 ? "Afternoon" : "Evening"
  const window = `${Math.round(stats.peakWindow.share * 100)}% of your trades landed between ${hourLabel(stats.peakWindow.start)} and ${hourLabel((stats.peakWindow.start + 6) % 24)}`
  if (stats.longShare === null) {
    return { name: `The ${time} Collector`, reason: `${window}, all of it spot.` }
  }
  const long = stats.longShare
  const style = long >= 0.65 ? "Bull" : long <= 0.35 ? "Bear" : "Switch"
  const lean =
    style === "Switch"
      ? `you opened long ${Math.round(long * 100)}% of the time`
      : `${Math.round((style === "Bull" ? long : 1 - long) * 100)}% of what you opened was ${style === "Bull" ? "long" : "short"}`
  return { name: `The ${time} ${style}`, reason: `${window}, and ${lean}.` }
}
