import { type MarketShare, formatMoney } from "@/lib/hyperliquid/wrapped"

// One market as a physical card, in the five looks of the ribbon film:
// deep green, mint, black, teal and white. Brand colours only.

export const CARD_W = 170
export const CARD_H = 230

const MARK =
  "M175.11589,99.27891c0,49.46366-30.3687,65.33789-46.47302,51.30413-13.11357-11.5031-17.02471-35.88989-36.81018-38.42055-25.07698-2.99085-27.37764,30.36839-43.94216,30.36839-19.3254,0-23.00642-27.83773-23.00642-42.33179,0-14.72405,4.14115-34.73961,20.47565-34.73961,19.09528,0,20.24566,28.75802,44.17226,27.14754,23.69661-1.61047,24.1567-31.51877,39.80103-44.17224,13.57335-11.27313,45.78283.69019,45.78283,50.84413Z"

export function Mark({ width, color }: { width: number; color: string }) {
  return (
    <svg width={width} height={width * 0.7} viewBox="22 46 156 110" aria-hidden style={{ display: "block" }}>
      <path d={MARK} fill={color} />
    </svg>
  )
}

interface Look {
  bg: string
  rim: number // how brightly the edge catches the light
}

// Dark glass in three tints. The light comes from the rim and from behind, never from the fill.
const INK = "rgba(255,255,255,0.95)"
const SUB = "rgba(234,251,247,0.56)"
const MINT = "#97FCE4"
const LOOKS: Look[] = [
  { bg: "linear-gradient(160deg, #0E2A26 0%, #06130F 52%, #020706 100%)", rim: 1 },
  { bg: "linear-gradient(160deg, #101616 0%, #070A0A 55%, #020303 100%)", rim: 0.7 },
  { bg: "linear-gradient(160deg, #0A1F1E 0%, #050D0D 55%, #020505 100%)", rim: 0.85 },
]

function Shell({ look, lead, children }: { look: Look; lead?: boolean; children: React.ReactNode }) {
  const k = look.rim * (lead ? 1.25 : 1)
  // the rim is a 1px border whose bright side swings round as the card turns
  const rim = `linear-gradient(calc(100deg + var(--sheen, 0.5) * 160deg), rgba(214,255,246,${0.95 * k}) 0%, rgba(151,252,228,${0.34 * k}) 18%, rgba(151,252,228,0.05) 46%, rgba(151,252,228,0.05) 62%, rgba(151,252,228,${0.5 * k}) 100%)`
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        borderRadius: 16,
        border: "1px solid transparent",
        background: `radial-gradient(130% 62% at 50% -12%, rgba(151,252,228,${lead ? 0.26 : 0.15}), rgba(151,252,228,0) 62%) padding-box, ${look.bg} padding-box, ${rim} border-box`,
        fontFeatureSettings: "'tnum'",
        boxShadow: `0 0 0 1px rgba(0,0,0,0.6), 0 0 26px rgba(151,252,228,${lead ? 0.22 : 0.1}), 0 0 84px rgba(80,210,193,${lead ? 0.2 : 0.08}), 0 1px 0 0 rgba(255,255,255,0.14) inset`,
      }}
    >
      {children}
      {/* a band of light that slides across as the card turns */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(112deg, rgba(255,255,255,0) calc(var(--sheen, 0.5) * 160% - 45%), rgba(190,255,240,0.13) calc(var(--sheen, 0.5) * 160% - 25%), rgba(255,255,255,0) calc(var(--sheen, 0.5) * 160% - 5%))",
        }}
      />
    </div>
  )
}

/** The back of every card, and the whole card before a wallet is read: the mark alone. */
export function CardBack({ index }: { index: number }) {
  const look = LOOKS[(index + 1) % LOOKS.length]
  return (
    <Shell look={look}>
      <div className="flex h-full items-center justify-center" style={{ filter: "drop-shadow(0 0 14px rgba(151,252,228,0.45))" }}>
        <Mark width={78} color={MINT} />
      </div>
    </Shell>
  )
}

export function CardFront({ market, index }: { market: MarketShare; index: number }) {
  const look = LOOKS[index % LOOKS.length]
  const lead = index === 0
  // this market's volume, week by week, from the first week it was traded
  const first = Math.max(0, market.weekly.findIndex((v) => v > 0))
  let last = market.weekly.length - 1
  while (last > first && market.weekly[last] === 0) last--
  const series = market.weekly.slice(first, last + 1)
  const hi = Math.max(...series, 1e-9)
  const points = (series.length > 1 ? series : [series[0] ?? 0, series[0] ?? 0]).map(
    (v, j, all) => [(j / (all.length - 1)) * 140, 38 - (v / hi) * 34] as const,
  )
  const line = points.map(([x, y], j) => `${j ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")
  const end = points[points.length - 1]
  const size = market.name.length <= 4 ? 40 : market.name.length <= 6 ? 31 : market.name.length <= 8 ? 24 : 18
  const id = `hlw-area-${index}`
  return (
    <Shell look={look} lead={lead}>
      <div className="absolute left-[14px] top-[14px]">
        <Mark width={21} color={MINT} />
      </div>
      <div className="absolute left-[14px] right-[10px] top-[44px] truncate font-semibold" style={{ fontSize: size, letterSpacing: "-0.03em", color: INK, lineHeight: "44px" }}>
        {market.name}
      </div>
      <div className="absolute left-[14px] top-[92px] text-[11.5px] font-medium" style={{ color: SUB }}>
        {market.trades.toLocaleString("en-US")} {market.trades === 1 ? "trade" : "trades"}
      </div>
      <svg width={140} height={46} className="absolute left-[14px] top-[120px] overflow-visible" aria-hidden style={{ filter: "drop-shadow(0 0 5px rgba(151,252,228,0.55))" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={MINT} stopOpacity={0.22} />
            <stop offset="1" stopColor={MINT} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${line} L140 46 L0 46 Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={MINT} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={end[0]} cy={end[1]} r={2.6} fill="#EAFBF7" />
      </svg>
      <div className="absolute bottom-[14px] left-[14px] right-[14px] flex items-baseline justify-between" style={{ color: INK }}>
        <span className="text-[12.5px] font-semibold">{formatMoney(market.volume)}</span>
        <span className="text-[10.5px] font-medium" style={{ color: market.pnl > 0 ? MINT : SUB }}>
          {formatMoney(market.pnl, true)}
        </span>
      </div>
    </Shell>
  )
}
