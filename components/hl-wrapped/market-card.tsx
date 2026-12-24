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
  fg: string
  sub: string
  acc: string
  line: string
  dark: boolean
}

const INK = "rgba(255,255,255,0.94)"
const DEEP = "#03211C"
const LOOKS: Look[] = [
  { bg: "linear-gradient(158deg, #0D4239 0%, #03211C 58%, #021813 100%)", fg: INK, sub: "rgba(255,255,255,0.58)", acc: "#97FCE4", line: "rgba(151,252,228,0.28)", dark: true },
  { bg: "linear-gradient(158deg, #C4FFF1 0%, #97FCE4 55%, #84EED6 100%)", fg: DEEP, sub: "rgba(3,33,28,0.62)", acc: DEEP, line: "rgba(3,33,28,0.14)", dark: false },
  { bg: "linear-gradient(158deg, #121B1C 0%, #070B0C 60%, #040607 100%)", fg: INK, sub: "rgba(255,255,255,0.55)", acc: "#97FCE4", line: "rgba(151,252,228,0.42)", dark: true },
  { bg: "linear-gradient(158deg, #7AE7D8 0%, #50D2C1 55%, #44C2B1 100%)", fg: DEEP, sub: "rgba(3,33,28,0.62)", acc: DEEP, line: "rgba(3,33,28,0.14)", dark: false },
  { bg: "linear-gradient(158deg, #FFFFFF 0%, #F2FFFB 55%, #E2FBF4 100%)", fg: DEEP, sub: "rgba(3,33,28,0.58)", acc: "#1E8F7F", line: "rgba(3,33,28,0.12)", dark: false },
]

function Shell({ look, children }: { look: Look; children: React.ReactNode }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        borderRadius: 14,
        background: look.bg,
        fontFeatureSettings: "'tnum'",
        boxShadow: `0 0 0 1px ${look.line} inset, 0 1px 0 0 rgba(255,255,255,${look.dark ? 0.16 : 0.6}) inset`,
      }}
    >
      {children}
      {/* a band of light that slides across as the card turns */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(112deg, rgba(255,255,255,0) calc(var(--sheen, 0.5) * 160% - 45%), rgba(255,255,255,${look.dark ? 0.16 : 0.32}) calc(var(--sheen, 0.5) * 160% - 25%), rgba(255,255,255,0) calc(var(--sheen, 0.5) * 160% - 5%))`,
        }}
      />
    </div>
  )
}

/** The back of every card, and the whole card before a wallet is read: the mark alone. */
export function CardBack({ index }: { index: number }) {
  const look = LOOKS[(index + 2) % LOOKS.length]
  return (
    <Shell look={look}>
      <div className="flex h-full items-center justify-center">
        <Mark width={84} color={look.acc} />
      </div>
    </Shell>
  )
}

export function CardFront({ market, index }: { market: MarketShare; index: number }) {
  const look = LOOKS[index % LOOKS.length]
  // this market's volume, week by week, from the first week it was traded
  const first = Math.max(0, market.weekly.findIndex((v) => v > 0))
  let last = market.weekly.length - 1
  while (last > first && market.weekly[last] === 0) last--
  const series = market.weekly.slice(first, last + 1)
  const hi = Math.max(...series, 1e-9)
  const points = (series.length > 1 ? series : [series[0] ?? 0, series[0] ?? 0]).map(
    (v, j, all) => [(j / (all.length - 1)) * 142, 38 - (v / hi) * 34] as const,
  )
  const line = points.map(([x, y], j) => `${j ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")
  const size = market.name.length <= 4 ? 40 : market.name.length <= 6 ? 31 : market.name.length <= 8 ? 24 : 18
  const id = `hlw-area-${index}`
  return (
    <Shell look={look}>
      <div className="absolute left-[14px] top-[14px]">
        <Mark width={21} color={look.acc} />
      </div>
      <div className="absolute left-[14px] right-[10px] top-[44px] truncate font-bold leading-none" style={{ fontSize: size, letterSpacing: "-0.03em", color: look.fg, lineHeight: "44px" }}>
        {market.name}
      </div>
      <div className="absolute left-[14px] top-[92px] text-[11.5px] font-medium" style={{ color: look.sub }}>
        {market.trades.toLocaleString("en-US")} {market.trades === 1 ? "trade" : "trades"}
      </div>
      <svg width={142} height={46} className="absolute left-[14px] top-[120px] overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={look.acc} stopOpacity={0.28} />
            <stop offset="1" stopColor={look.acc} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${line} L142 46 L0 46 Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={look.acc} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <div className="absolute bottom-[14px] left-[14px] right-[14px] flex items-baseline justify-between" style={{ color: look.fg }}>
        <span className="text-[12.5px] font-semibold">{formatMoney(market.volume)}</span>
        <span className="text-[10.5px] font-medium" style={{ color: look.sub }}>
          {formatMoney(market.pnl, true)}
        </span>
      </div>
    </Shell>
  )
}
