// Draws each face of the card as three masks for the metal shader:
// red is engraved, green is the soft inlay, blue is the main inlay.
// One short line and at most one number per face.

import {
  type Money,
  type WrappedStats,
  YEAR,
  dateOfDay,
  finishFor,
  formatMoney,
  shortAddress,
} from "@/lib/hyperliquid/wrapped"

export const FACE_W = 1080
export const FACE_H = 1620

const ENGRAVE = "#ff0000"
const SOFT = "#00ff00"
const INK = "#0000ff"
const M = 104 // margin

// Official Hyperliquid mark, viewBox 0 0 200 200.
const MARK =
  "M175.11589,99.27891c0,49.46366-30.3687,65.33789-46.47302,51.30413-13.11357-11.5031-17.02471-35.88989-36.81018-38.42055-25.07698-2.99085-27.37764,30.36839-43.94216,30.36839-19.3254,0-23.00642-27.83773-23.00642-42.33179,0-14.72405,4.14115-34.73961,20.47565-34.73961,19.09528,0,20.24566,28.75802,44.17226,27.14754,23.69661-1.61047,24.1567-31.51877,39.80103-44.17224,13.57335-11.27313,45.78283.69019,45.78283,50.84413Z"

export interface FaceFonts {
  sans: string
  serif: string
}

export interface Face {
  id: string
  spoken: string // what a screen reader hears for this face
  draw(ctx: CanvasRenderingContext2D, fonts: FaceFonts): void
}

type Ctx = CanvasRenderingContext2D

function mark(ctx: Ctx, cx: number, cy: number, size: number, color: string) {
  const s = size / 200
  ctx.save()
  ctx.translate(cx - 100 * s, cy - 100 * s)
  ctx.scale(s, s)
  ctx.fillStyle = color
  ctx.fill(new Path2D(MARK))
  ctx.restore()
}

// The mark as a field of dots, the way it sits on the House of HYPE card.
function halftoneMark(ctx: Ctx, cx: number, cy: number, size: number, color: string) {
  const s = size / 200
  const path = new Path2D(MARK)
  const step = 15
  ctx.save()
  ctx.fillStyle = color
  for (let y = cy - size / 2; y <= cy + size / 2; y += step) {
    for (let x = cx - size / 2; x <= cx + size / 2; x += step) {
      const lx = (x - cx) / s + 100
      const ly = (y - cy) / s + 100
      if (!ctx.isPointInPath(path, lx, ly)) continue
      ctx.beginPath()
      ctx.arc(x, y, 4.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function fitText(ctx: Ctx, text: string, family: string, weight: number, max: number, width: number): number {
  let size = max
  for (; size > 40; size -= 4) {
    ctx.font = `${weight} ${size}px ${family}`
    if (ctx.measureText(text).width <= width) break
  }
  return size
}

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function base(ctx: Ctx) {
  ctx.globalCompositeOperation = "source-over"
  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, FACE_W, FACE_H)
  ctx.globalCompositeOperation = "lighter"
  ctx.textBaseline = "alphabetic"
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
}

// Small engraved mark and the face count, shared by every stat face.
function footer(ctx: Ctx, fonts: FaceFonts, index: number, total: number) {
  mark(ctx, M + 44, FACE_H - M - 16, 124, ENGRAVE)
  ctx.font = `500 44px ${fonts.sans}`
  ctx.fillStyle = ENGRAVE
  ctx.textAlign = "right"
  const pad = (n: number) => String(n).padStart(2, "0")
  ctx.fillText(`${pad(index)}/${pad(total)}`, FACE_W - M, FACE_H - M)
  ctx.textAlign = "left"
}

function statText(ctx: Ctx, fonts: FaceFonts, hero: string, line: string) {
  const width = FACE_W - M * 2
  const size = fitText(ctx, hero, fonts.serif, 400, 250, width)
  ctx.font = `400 ${size}px ${fonts.serif}`
  ctx.fillStyle = INK
  ctx.fillText(hero, M - size * 0.03, 1130)
  ctx.font = `500 50px ${fonts.sans}`
  ctx.fillStyle = SOFT
  wrap(ctx, line, width).forEach((text, i) => ctx.fillText(text, M, 1226 + i * 68))
}

const ART = { x: M, y: 150, w: FACE_W - M * 2, h: 640 }

// Counts are drawn on a square root scale so quiet weeks still leave a mark.
const soften = (v: number, max: number) => Math.sqrt(Math.max(0, v) / max)

function bars(ctx: Ctx, values: number[], highlight = -1, scale: (v: number, max: number) => number = (v, max) => v / max) {
  const max = Math.max(...values, 1e-9)
  const gap = values.length > 40 ? 3 : 18
  const bw = (ART.w - gap * (values.length - 1)) / values.length
  values.forEach((v, i) => {
    const h = Math.max(bw, scale(v, max) * ART.h)
    ctx.fillStyle = i === highlight ? SOFT : ENGRAVE
    ctx.beginPath()
    ctx.roundRect(ART.x + i * (bw + gap), ART.y + ART.h - h, bw, h, Math.min(bw / 2, 14))
    ctx.fill()
  })
}

function ring(ctx: Ctx, values: number[], highlight = -1) {
  const max = Math.max(...values, 1e-9)
  const cx = FACE_W / 2
  const cy = ART.y + ART.h / 2
  const inner = 120
  const outer = ART.h / 2
  ctx.lineWidth = values.length > 30 ? 13 : 24
  values.forEach((v, i) => {
    const angle = (i / values.length) * Math.PI * 2 - Math.PI / 2
    const r = inner + 16 + soften(v, max) * (outer - inner - 16)
    ctx.strokeStyle = i === highlight ? SOFT : ENGRAVE
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
    ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    ctx.stroke()
  })
}

function curve(ctx: Ctx, values: number[]) {
  if (values.length < 2) return
  const total = values.length
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const span = max - min || 1
  const x = (i: number) => ART.x + (i / (total - 1)) * ART.w
  const y = (v: number) => ART.y + ART.h - ((v - min) / span) * ART.h
  // zero line, so the eye knows where even sits
  ctx.strokeStyle = ENGRAVE
  ctx.lineWidth = 3
  ctx.setLineDash([2, 16])
  ctx.beginPath()
  ctx.moveTo(ART.x, y(0))
  ctx.lineTo(ART.x + ART.w, y(0))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.lineWidth = 16
  ctx.beginPath()
  values.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))))
  ctx.stroke()
  ctx.fillStyle = SOFT
  ctx.beginPath()
  ctx.arc(x(values.length - 1), y(values[values.length - 1]), 20, 0, Math.PI * 2)
  ctx.fill()
}

function yearGrid(ctx: Ctx, daily: number[]) {
  // one row per month, one mark per day
  const cols = 31
  const cell = ART.w / cols
  const rowH = ART.h / 12
  let d = 0
  for (let month = 0; month < 12; month++) {
    const length = new Date(Date.UTC(YEAR, month + 1, 0)).getUTCDate()
    for (let day = 0; day < length; day++, d++) {
      const cx = ART.x + day * cell + cell / 2
      const cy = ART.y + month * rowH + rowH / 2
      ctx.fillStyle = ENGRAVE
      ctx.beginPath()
      if (daily[d] > 0) ctx.roundRect(cx - cell * 0.38, cy - rowH * 0.34, cell * 0.76, rowH * 0.68, 7)
      else ctx.arc(cx, cy, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function marketArcs(ctx: Ctx, stats: WrappedStats) {
  // the top market sweeps most of the way round, the rest are drawn against it
  const cx = FACE_W / 2
  const cy = ART.y + ART.h / 2
  const top = stats.markets.slice(0, 5)
  const lead = top[0]?.volume || 1
  ctx.lineWidth = 34
  top.forEach((market, i) => {
    const r = ART.h / 2 - 17 - i * 58
    ctx.strokeStyle = i === 0 ? SOFT : ENGRAVE
    ctx.beginPath()
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.03, (market.volume / lead) * 0.82) * Math.PI * 2)
    ctx.stroke()
  })
}

function leanBar(ctx: Ctx, long: number) {
  const h = 150
  const y = ART.y + ART.h - h - 80
  const gap = 18
  const wl = Math.max(h, Math.min(ART.w - h - gap, (ART.w - gap) * long))
  ctx.fillStyle = SOFT
  ctx.beginPath()
  ctx.roundRect(ART.x, y, wl, h, 28)
  ctx.fill()
  ctx.fillStyle = ENGRAVE
  ctx.beginPath()
  ctx.roundRect(ART.x + wl + gap, y, ART.w - wl - gap, h, 28)
  ctx.fill()
}

function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${hour < 12 ? "AM" : "PM"}`
}

function dayLabel(day: number): string {
  return dateOfDay(day).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })
}

export interface CoverState {
  address?: string
  line: string
}

export function coverFace(state: CoverState): Face {
  return {
    id: "cover",
    spoken: `Hyperliquid ${YEAR}. ${state.line}`,
    draw(ctx, fonts) {
      base(ctx)
      halftoneMark(ctx, FACE_W / 2, 500, 1040, SOFT)
      ctx.font = `400 250px ${fonts.serif}`
      ctx.fillStyle = INK
      ctx.fillText(String(YEAR), M - 8, 1130)
      ctx.font = `500 50px ${fonts.sans}`
      ctx.fillStyle = SOFT
      wrap(ctx, state.line, FACE_W - M * 2).forEach((text, i) => ctx.fillText(text, M, 1226 + i * 68))
      if (state.address) {
        ctx.font = `500 44px ${fonts.sans}`
        ctx.fillStyle = ENGRAVE
        ctx.fillText(shortAddress(state.address), M, FACE_H - M)
      }
      ctx.textAlign = "right"
      ctx.font = `500 44px ${fonts.sans}`
      ctx.fillStyle = ENGRAVE
      ctx.fillText("Wrapped", FACE_W - M, FACE_H - M)
      ctx.textAlign = "left"
    },
  }
}

export function buildFaces(stats: WrappedStats, money: Money): Face[] {
  const finish = finishFor(stats.volume)
  const specs: { id: string; hero: string; line: string; art: (ctx: Ctx, fonts: FaceFonts) => void }[] = []

  specs.push({
    id: "volume",
    hero: formatMoney(stats.volume, money),
    // A wallet with more fills than the API keeps cannot claim the whole year.
    line: stats.truncated ? "traded in the fills the API still keeps." : "traded on Hyperliquid this year.",
    art: (ctx) => bars(ctx, stats.monthlyVolume),
  })
  specs.push({
    id: "trades",
    hero: stats.trades.toLocaleString("en-US"),
    line: stats.trades === 1 ? "trade, settled onchain." : "trades, every one settled onchain.",
    art: (ctx) => ring(ctx, stats.weeklyTrades),
  })
  if (stats.markets[0]) {
    specs.push({
      id: "market",
      hero: stats.markets[0].name,
      line: stats.marketCount > 1 ? "was the market you traded most." : "was the one market you traded.",
      art: (ctx) => marketArcs(ctx, stats),
    })
  }
  specs.push({
    id: "pnl",
    hero: formatMoney(stats.realizedPnl, money, true),
    line: "realized after fees.",
    art: (ctx) => curve(ctx, stats.cumulativePnl.slice(Math.max(0, stats.dailyTrades.findIndex((n) => n > 0)))),
  })
  if (stats.bestDay) {
    const best = stats.bestDay
    const weekly: number[] = new Array(53).fill(0)
    stats.dailyPnl.forEach((v, d) => (weekly[Math.min(52, Math.floor(d / 7))] += Math.max(0, v)))
    specs.push({
      id: "best-day",
      hero: dayLabel(best.day),
      line: stats.truncated ? "was your best day in that stretch." : "was your best day of the year.",
      art: (ctx) => bars(ctx, weekly, Math.min(52, Math.floor(best.day / 7)), soften),
    })
  }
  specs.push({
    id: "days",
    hero: String(stats.activeDays),
    line: stats.activeDays === 1 ? "day you showed up to trade." : "days you showed up to trade.",
    art: (ctx) => yearGrid(ctx, stats.dailyTrades),
  })
  specs.push({
    id: "hour",
    hero: hourLabel(stats.busiestHour),
    line: "was your busiest hour.",
    art: (ctx) => ring(ctx, stats.hourly, stats.busiestHour),
  })
  if (stats.longShare !== null) {
    const long = stats.longShare
    const leanLong = long >= 0.5
    specs.push({
      id: "lean",
      hero: `${Math.round((leanLong ? long : 1 - long) * 100)}% ${leanLong ? "long" : "short"}`,
      line: "is how you leaned when you opened.",
      art: (ctx) => leanBar(ctx, long),
    })
  }
  specs.push({
    id: "finish",
    hero: finish.name,
    line: "is your finish, earned by volume.",
    art: (ctx) => mark(ctx, FACE_W / 2, ART.y + ART.h / 2, 1040, ENGRAVE),
  })

  const total = specs.length + 1
  const cover = coverFace({
    address: stats.address,
    line: stats.truncated ? "Your most recent fills on Hyperliquid." : "Your year on Hyperliquid.",
  })
  return [
    cover,
    ...specs.map((spec, i): Face => ({
      id: spec.id,
      spoken: `${spec.hero} ${spec.line}`,
      draw(ctx, fonts) {
        base(ctx)
        spec.art(ctx, fonts)
        statText(ctx, fonts, spec.hero, spec.line)
        footer(ctx, fonts, i + 2, total)
      },
    })),
  ]
}
