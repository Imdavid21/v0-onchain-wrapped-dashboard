"use client"

import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react"
import {
  type TraderType,
  type WrappedStats,
  YEAR,
  dateOfDay,
  finishFor,
  formatMoney,
  hourLabel,
  shortAddress,
} from "@/lib/hyperliquid/wrapped"
import { type FaceFonts, buildFaces } from "./faces"
import { MetalCard } from "./metal-card"

// The year, told one scene at a time inside the card.

export const MARK =
  "M175.11589,99.27891c0,49.46366-30.3687,65.33789-46.47302,51.30413-13.11357-11.5031-17.02471-35.88989-36.81018-38.42055-25.07698-2.99085-27.37764,30.36839-43.94216,30.36839-19.3254,0-23.00642-27.83773-23.00642-42.33179,0-14.72405,4.14115-34.73961,20.47565-34.73961,19.09528,0,20.24566,28.75802,44.17226,27.14754,23.69661-1.61047,24.1567-31.51877,39.80103-44.17224,13.57335-11.27313,45.78283.69019,45.78283,50.84413Z"

export function Mark({ size, glow = false }: { size: number; glow?: boolean }) {
  return (
    <svg
      width={size}
      height={size * 0.56}
      viewBox="22 46 156 110"
      aria-hidden
      style={glow ? { filter: "drop-shadow(0 0 28px rgba(80,210,193,0.55))" } : undefined}
    >
      <defs>
        <linearGradient id="hlw-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#50D2C1" />
          <stop offset="0.55" stopColor="#97FCE4" />
          <stop offset="1" stopColor="#EAFBF7" />
        </linearGradient>
      </defs>
      <path d={MARK} fill="url(#hlw-mark)" />
    </svg>
  )
}

export type SceneId = "total" | "markets" | "hours" | "type" | "profit" | "best" | "summary"

export interface SceneInfo {
  id: SceneId
  label: string
  caption: [string, string] // plain part, lit part
  side: "left" | "right" | "center" // where the card stands on a wide screen
}

export function scenesFor(stats: WrappedStats): SceneInfo[] {
  const all: SceneInfo[] = [
    { id: "total", label: "Total traded", caption: ["Your whole year,", "in one number."], side: "left" },
    { id: "markets", label: "Your top markets", caption: ["The markets", "you called home."], side: "right" },
    { id: "hours", label: "When you trade", caption: ["The hours", "you kept."], side: "left" },
    { id: "type", label: "Your trader type", caption: ["", ""], side: "center" },
    { id: "profit", label: "Your year in profit", caption: ["The days", "that paid."], side: "right" },
    { id: "best", label: "Close of the year", caption: ["The close", "you will remember."], side: "left" },
    { id: "summary", label: `Your ${YEAR}, in one card`, caption: [`All of ${YEAR},`, "on one card."], side: "right" },
  ]
  return all.filter((scene) => scene.id !== "best" || stats.bestTrade)
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const shortDay = (day: number) =>
  dateOfDay(day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
const shortDate = (time: number) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric" })
const price = (v: number) =>
  `$${v.toLocaleString("en-US", { maximumFractionDigits: v >= 1000 ? 0 : v >= 1 ? 2 : 5 })}`

// Runs a figure up from nothing, the way the film counts its numbers in.
function useCount(target: number, ms = 1300): number {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setValue(target * (1 - Math.pow(1 - t, 4)))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}

const step = (i: number): CSSProperties => ({ "--i": i }) as CSSProperties
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-white">{children}</strong>
const Lead = ({ children, i = 0 }: { children: ReactNode; i?: number }) => (
  <p className="hlw-in text-[25px] leading-[1.36] tracking-[-0.01em] text-[#EAFBF7]/75" style={step(i)}>
    {children}
  </p>
)
const Small = ({ children, i = 0 }: { children: ReactNode; i?: number }) => (
  <p className="hlw-in text-[13px] leading-relaxed text-[#EAFBF7]/50" style={step(i)}>
    {children}
  </p>
)
const STRIPES = "repeating-linear-gradient(to top, currentColor 0 2px, transparent 2px 4px)"

function Total({ stats }: { stats: WrappedStats }) {
  const volume = useCount(stats.volume)
  const trades = useCount(stats.trades)
  const { bars, last, top } = useMemo(() => {
    let run = 0
    const cumulative = stats.weeklyVolume.map((v) => (run += v))
    let end = 52
    while (end > 0 && stats.weeklyVolume[end] === 0) end--
    // start a few weeks before the first trade, so the climb has a floor to rise from
    const first = Math.max(0, stats.weeklyVolume.findIndex((v) => v > 0) - 3)
    return { bars: cumulative.slice(first, end + 1), last: end - first, top: run || 1 }
  }, [stats])
  const best = stats.monthlyVolume.indexOf(Math.max(...stats.monthlyVolume))
  return (
    <>
      <Lead>
        You traded <B>{formatMoney(volume)}</B> across <B>{Math.round(trades).toLocaleString("en-US")} trades</B> on{" "}
        <B>
          {stats.marketCount} {stats.marketCount === 1 ? "market" : "markets"}
        </B>{" "}
        {stats.truncated ? "in the fills the API still keeps." : "this year."}
      </Lead>
      <div className="hlw-in relative mt-auto flex h-[290px] items-end gap-[3px]" style={step(2)}>
        {bars.map((v, i) => (
          <div
            key={i}
            className="hlw-grow relative flex-1 rounded-t-[2px]"
            style={{
              ...step(i * 0.22),
              height: `${Math.max(1.2, (v / top) * 100)}%`,
              color: i === last ? "#97FCE4" : "rgba(234,251,247,0.20)",
              background: i === last ? "linear-gradient(to top, #50D2C1, #EAFBF7)" : STRIPES,
            }}
          >
            {i === last && (
              <span className="absolute -top-7 right-0 rounded-full border border-[#EAFBF7]/25 bg-black/60 px-2 py-0.5 text-[11px] text-[#EAFBF7]">
                You
              </span>
            )}
          </div>
        ))}
      </div>
      <Small i={3}>Your volume, added up week by week.</Small>
      <p className="hlw-in mt-3 text-[15px] text-[#EAFBF7]/75" style={step(4)}>
        <B>{MONTHS[best]}</B> was your busiest month, with {formatMoney(stats.monthlyVolume[best])}.
      </p>
    </>
  )
}

function Markets({ stats }: { stats: WrappedStats }) {
  const top = stats.markets.slice(0, 5)
  const sum = top.reduce((a, m) => a + m.volume, 0) || 1
  const tones = ["#97FCE4", "rgba(234,251,247,0.42)", "rgba(234,251,247,0.28)", "rgba(234,251,247,0.18)", "rgba(234,251,247,0.10)"]
  // one hundred squares, handed out by share, largest remainder first
  const cells = useMemo(() => {
    const exact = top.map((m) => (m.volume / sum) * 100)
    const counts = exact.map(Math.floor)
    let left = 100 - counts.reduce((a, b) => a + b, 0)
    exact
      .map((v, i) => ({ i, r: v - Math.floor(v) }))
      .sort((a, b) => b.r - a.r)
      .forEach(({ i }) => left-- > 0 && counts[i]++)
    return counts.flatMap((n, i) => new Array<number>(n).fill(i))
  }, [top, sum])
  return (
    <>
      <Lead>
        <B>{top[0]?.name}</B> was home base.
      </Lead>
      <div className="my-auto flex items-center gap-5">
        <div className="grid shrink-0 grid-cols-10 gap-[4px]">
          {cells.map((tone, i) => (
            <span
              key={i}
              className="hlw-pop h-[19px] w-[19px] rounded-[4px]"
              style={{
                ...step(i * 0.12),
                background: tone === 0 ? "linear-gradient(135deg, #EAFBF7, #97FCE4 45%, #50D2C1)" : tones[tone],
              }}
            />
          ))}
        </div>
        <ul className="min-w-0 flex-1">
          {top.map((market, i) => (
            <li
              key={market.name}
              className="hlw-in flex items-center gap-2 border-b border-[#EAFBF7]/10 py-[9px] last:border-0"
              style={step(4 + i)}
            >
              <span className="h-[7px] w-[7px] shrink-0 rounded-[2px]" style={{ background: tones[i] }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-[#EAFBF7]">{market.name}</span>
                <span className="block text-[11px] text-[#EAFBF7]/45">
                  {market.trades.toLocaleString("en-US")} {market.trades === 1 ? "trade" : "trades"}
                </span>
              </span>
              <span className="text-[13px] text-[#EAFBF7]">{formatMoney(market.volume)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <Small i={9}>Each square is 1% of the volume in these markets.</Small>
        <p className="hlw-in mt-3 text-[15px] text-[#EAFBF7]/75" style={step(10)}>
          You traded {stats.marketCount} {stats.marketCount === 1 ? "market" : "markets"}
          {stats.truncated ? "" : " this year"}.{top[1] ? ` ${top[1].name} came second.` : ""}
        </p>
      </div>
    </>
  )
}

function Hours({ stats }: { stats: WrappedStats }) {
  const max = Math.max(...stats.hourly, 1)
  const { start, share } = stats.peakWindow
  const inWindow = (h: number) => (h - start + 24) % 24 < 6
  const c = 150
  return (
    <>
      <Lead>
        <B>{Math.round(share * 100)}%</B> of your trades landed between <B>{hourLabel(start)}</B> and{" "}
        <B>{hourLabel((start + 6) % 24)}</B>.
      </Lead>
      <div className="hlw-in relative mx-auto mt-auto h-[300px] w-[300px]" style={step(2)}>
        <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
          {stats.hourly.map((count, h) => {
            const angle = (h / 24) * Math.PI * 2 - Math.PI / 2
            const r1 = 66
            const r2 = r1 + 10 + Math.sqrt(count / max) * 48
            return (
              <line
                key={h}
                className="hlw-in"
                style={step(2 + h * 0.15)}
                x1={c + Math.cos(angle) * r1}
                y1={c + Math.sin(angle) * r1}
                x2={c + Math.cos(angle) * r2}
                y2={c + Math.sin(angle) * r2}
                stroke={inWindow(h) ? "#97FCE4" : "rgba(234,251,247,0.22)"}
                strokeWidth={h === stats.busiestHour ? 9 : 6}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[26px] text-white">
          {hourLabel(stats.busiestHour).replace(" ", "").toLowerCase()}
        </span>
        {[
          ["12 AM", "left-1/2 top-0 -translate-x-1/2"],
          ["6 AM", "right-0 top-1/2 -translate-y-1/2"],
          ["12 PM", "bottom-0 left-1/2 -translate-x-1/2"],
          ["6 PM", "left-0 top-1/2 -translate-y-1/2"],
        ].map(([text, place]) => (
          <span key={text} className={`absolute text-[10px] text-[#EAFBF7]/40 ${place}`}>
            {text}
          </span>
        ))}
      </div>
      <p className="hlw-in mt-auto text-[15px] text-[#EAFBF7]/75" style={step(5)}>
        Your busiest hour was <B>{hourLabel(stats.busiestHour)}</B>, in your local time.
      </p>
    </>
  )
}

function Type({ stats, type, fonts }: { stats: WrappedStats; type: TraderType; fonts: FaceFonts }) {
  const faces = useMemo(() => buildFaces(stats), [stats])
  return (
    <>
      <Lead>
        After <B>{stats.trades.toLocaleString("en-US")} trades</B>, you are
      </Lead>
      <div className="hlw-in mt-3 flex flex-1 flex-col items-center justify-center" style={step(2)}>
        <MetalCard faces={faces} look={finishFor(stats.volume)} fonts={fonts} maxWidth={214} />
      </div>
      <Small i={4}>{type.reason} Turn the card over for the rest.</Small>
    </>
  )
}

function Profit({ stats }: { stats: WrappedStats }) {
  const pnl = useCount(stats.realizedPnl)
  const up = stats.realizedPnl >= 0
  const days = stats.greenestDays
  const top = days[0]?.pnl || 1
  const month = stats.monthlyPnl.indexOf(Math.max(...stats.monthlyPnl))
  return (
    <>
      <Lead>
        You finished {stats.truncated ? "this stretch" : YEAR}{" "}
        <strong className={`font-semibold ${up ? "text-[#97FCE4]" : "text-white"}`}>{formatMoney(pnl, true)}</strong>{" "}
        {up ? "in profit." : "after fees."}
      </Lead>
      {days.length > 0 ? (
        <>
          <p className="hlw-in mt-5 text-[11px] uppercase tracking-[0.16em] text-[#EAFBF7]/40" style={step(1)}>
            Your {days.length === 1 ? "greenest day" : `${days.length} greenest days`}
          </p>
          <div className="mt-auto flex h-[250px] items-end gap-2">
            {days.map((d, i) => (
              <div key={d.day} className="flex h-full flex-1 flex-col justify-end">
                <div
                  className="hlw-grow rounded-t-[4px]"
                  style={{
                    ...step(2 + i * 1.4),
                    height: `${Math.max(2, (d.pnl / top) * 100)}%`,
                    color: `rgba(151,252,228,${i === 0 ? 0 : 0.55 - i * 0.08})`,
                    background: i === 0 ? "linear-gradient(to top, #50D2C1, #97FCE4 70%, #EAFBF7)" : STRIPES,
                    boxShadow: i === 0 ? "0 0 34px rgba(80,210,193,0.45)" : undefined,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            {days.map((d) => (
              <span key={d.day} className="flex-1 text-center text-[11px] text-[#EAFBF7]/45">
                {shortDay(d.day)}
              </span>
            ))}
          </div>
        </>
      ) : (
        <p className="hlw-in my-auto text-[15px] text-[#EAFBF7]/60" style={step(1)}>
          No day closed green in the fills we could read.
        </p>
      )}
      {stats.monthlyPnl[month] > 0 && (
        <p className="hlw-in mt-4 text-[15px] text-[#EAFBF7]/75" style={step(8)}>
          {MONTHS[month]} was your best month: <B>{formatMoney(stats.monthlyPnl[month], true)}</B>.
        </p>
      )}
      <Small i={9}>Realized in {YEAR}, after trading fees and before funding. Days are in UTC.</Small>
    </>
  )
}

function Best({ stats }: { stats: WrappedStats }) {
  const best = stats.bestTrade
  const move = useCount(best?.move ? best.move * 100 : 0)
  const pnl = useCount(best?.pnl ?? 0)
  if (!best) return null
  return (
    <>
      <Lead>
        Your best close: <strong className="font-semibold text-[#97FCE4]">{formatMoney(pnl, true)}</strong> on{" "}
        <B>{shortDate(best.time)}</B>.
      </Lead>
      <div
        className="hlw-in relative mt-6 flex flex-1 flex-col overflow-hidden rounded-[18px] border border-[#EAFBF7]/10 p-5"
        style={{
          ...step(2),
          background:
            "radial-gradient(120% 70% at 50% 108%, rgba(151,252,228,0.55), rgba(80,210,193,0.22) 38%, rgba(3,33,28,0.5) 62%, rgba(0,0,0,0) 100%), #050908",
        }}
      >
        <div className="flex items-center justify-between text-[13px]">
          <span className="text-white">{best.market}</span>
          <span className="text-[#EAFBF7]/50">Closed {best.side}</span>
        </div>
        <div className="mt-auto">
          {best.move !== null && (
            <>
              <p className="text-[64px] font-semibold leading-none tracking-[-0.03em] text-[#97FCE4]">
                +{move.toFixed(move >= 100 ? 0 : 1)}%
              </p>
              <p className="mt-2 text-[13px] text-[#EAFBF7]/60">of price move, captured.</p>
            </>
          )}
          <div className="mt-5 flex gap-8 border-t border-[#EAFBF7]/10 pt-4 text-[13px]">
            <div>
              <p className="text-[#EAFBF7]/45">Closed at</p>
              <p className="mt-0.5 text-white">{price(best.price)}</p>
            </div>
            <div>
              <p className="text-[#EAFBF7]/45">Profit</p>
              <p className="mt-0.5 text-white">{formatMoney(best.pnl, true)}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Small i={4}>The single most profitable close among your fills, before its fee.</Small>
      </div>
    </>
  )
}

export interface SummaryActions {
  onShare(): void
  onSave(hidden: boolean): void
  onCopy(): void
  note: string
}

function Tile({ label, children, i, className = "", style }: { label: string; children: ReactNode; i: number; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`hlw-in flex flex-col justify-between rounded-[14px] border border-[#EAFBF7]/10 bg-[#070b0a] p-3 ${className}`}
      style={{ ...step(i), ...style }}
    >
      <p className="text-[11px] text-[#EAFBF7]/50">{label}</p>
      {children}
    </div>
  )
}

function Summary({ stats, type, span, actions }: { stats: WrappedStats; type: TraderType; span: string; actions: SummaryActions }) {
  const [hidden, setHidden] = useState(false)
  const money = (v: number, signed = false) => (hidden ? "$•••" : formatMoney(v, signed))
  const max = Math.max(...stats.monthlyVolume, 1)
  const button =
    "flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97FCE4]"
  return (
    <>
      <div className="grid grid-cols-6 gap-2">
        <Tile
          label="Your trader type"
          i={0}
          className="col-span-4 h-[184px]"
          style={{
            background:
              "radial-gradient(130% 90% at 80% 115%, rgba(234,251,247,0.9), rgba(151,252,228,0.7) 22%, rgba(80,210,193,0.35) 45%, rgba(3,33,28,0.7) 70%, #050908 100%)",
          }}
        >
          <p className="max-w-[190px] text-[27px] leading-[1.08] tracking-[-0.02em] text-white">{type.name}</p>
        </Tile>
        <Tile label="Traded" i={1} className="col-span-2 h-[184px]">
          <p className="-mt-6 text-[19px] text-white">{money(stats.volume)}</p>
          <div className="flex h-[84px] items-end gap-[3px]">
            {stats.monthlyVolume.map((v, m) => (
              <span
                key={m}
                className="flex-1 rounded-t-[2px]"
                style={{ height: `${Math.max(4, (v / max) * 100)}%`, color: "#97FCE4", background: STRIPES, opacity: v > 0 ? 1 : 0.25 }}
              />
            ))}
          </div>
        </Tile>
        <Tile label={`Year PnL`} i={2} className="col-span-3 h-[104px]">
          <p className={`text-[27px] tracking-[-0.02em] ${stats.realizedPnl >= 0 ? "text-[#97FCE4]" : "text-white"}`}>
            {money(stats.realizedPnl, true)}
          </p>
        </Tile>
        <Tile label="Best close" i={3} className="col-span-3 h-[104px]">
          <p className="text-[27px] tracking-[-0.02em] text-[#97FCE4]">
            {stats.bestTrade ? money(stats.bestTrade.pnl, true) : "None yet"}
          </p>
        </Tile>
        <Tile label="Top market" i={4} className="col-span-2 h-[92px]">
          <p className="truncate text-[20px] text-white">{stats.markets[0]?.name}</p>
        </Tile>
        <Tile label="Days traded" i={5} className="col-span-2 h-[92px]">
          <p className="text-[20px] text-white">{stats.activeDays}</p>
        </Tile>
        <Tile label="Busiest hour" i={6} className="col-span-2 h-[92px]">
          <p className="text-[20px] text-white">{hourLabel(stats.busiestHour)}</p>
        </Tile>
      </div>

      <label className="hlw-in mt-3 flex cursor-pointer items-center gap-2 text-[13px] text-[#EAFBF7]/80" style={step(7)}>
        <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="peer sr-only" />
        <span className="relative h-[16px] w-[28px] rounded-full bg-[#EAFBF7]/20 transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-3 after:w-3 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#50D2C1] peer-checked:after:translate-x-3 peer-focus-visible:ring-2 peer-focus-visible:ring-[#97FCE4]" />
        Hide dollar amounts
      </label>
      <div className="hlw-in mt-3 flex gap-2" style={step(8)}>
        <button type="button" onClick={actions.onShare} className={`${button} bg-[#EAFBF7] text-black hover:bg-white`}>
          Share on X
        </button>
        <button type="button" onClick={() => actions.onSave(hidden)} className={`${button} border border-[#EAFBF7]/15 text-[#EAFBF7] hover:border-[#97FCE4]`}>
          Save image
        </button>
        <button type="button" onClick={actions.onCopy} className={`${button} border border-[#EAFBF7]/15 text-[#EAFBF7] hover:border-[#97FCE4]`}>
          Copy link
        </button>
      </div>
      <p role="status" className="mt-auto min-h-[16px] pt-2 text-[11px] leading-snug text-[#EAFBF7]/45">
        {actions.note ||
          `Fills ${span}, ${YEAR}, from the public Hyperliquid API. Profit is realized, after trading fees and before funding. Not financial advice.`}
      </p>
    </>
  )
}

export function Scene(props: {
  scene: SceneInfo
  number: number
  stats: WrappedStats
  type: TraderType
  fonts: FaceFonts
  span: string
  actions: SummaryActions
}) {
  const { scene, stats } = props
  return (
    <div key={scene.id} className="flex h-full flex-col px-8 pb-7 pt-7">
      <header className="hlw-in mb-6 flex h-9 shrink-0 items-center justify-between">
        <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EAFBF7]">
          <span className="font-normal text-[#50D2C1]">{String(props.number).padStart(2, "0")}</span>
          {scene.label}
        </p>
        <Mark size={58} glow />
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        {scene.id === "total" && <Total stats={stats} />}
        {scene.id === "markets" && <Markets stats={stats} />}
        {scene.id === "hours" && <Hours stats={stats} />}
        {scene.id === "type" && <Type stats={stats} type={props.type} fonts={props.fonts} />}
        {scene.id === "profit" && <Profit stats={stats} />}
        {scene.id === "best" && <Best stats={stats} />}
        {scene.id === "summary" && <Summary stats={stats} type={props.type} span={props.span} actions={props.actions} />}
      </div>
    </div>
  )
}

export function addressChip(address: string) {
  return shortAddress(address).toUpperCase().replace("0X", "0x")
}
