// Draws the two sides of the card as three masks for the plate shader:
// red is etched, green is the soft inlay, blue is the main inlay.
// The front carries one figure and one line. The back is the spec plate.

import {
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

function curve(ctx: Ctx, values: number[], box: { x: number; y: number; w: number; h: number }) {
  if (values.length < 2) return
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const span = max - min || 1
  const x = (i: number) => box.x + (i / (values.length - 1)) * box.w
  const y = (v: number) => box.y + box.h - ((v - min) / span) * box.h
  // zero line, so the eye knows where even sits
  ctx.strokeStyle = ENGRAVE
  ctx.lineWidth = 3
  ctx.setLineDash([2, 16])
  ctx.beginPath()
  ctx.moveTo(box.x, y(0))
  ctx.lineTo(box.x + box.w, y(0))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.lineWidth = 12
  ctx.beginPath()
  values.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))))
  ctx.stroke()
  ctx.fillStyle = SOFT
  ctx.beginPath()
  ctx.arc(x(values.length - 1), y(values[values.length - 1]), 17, 0, Math.PI * 2)
  ctx.fill()
}

// Bottom line shared by both sides: small etched words left and right.
function footer(ctx: Ctx, fonts: FaceFonts, left: string, right: string) {
  ctx.font = `500 42px ${fonts.sans}`
  ctx.fillStyle = ENGRAVE
  ctx.fillText(left, M, FACE_H - M)
  ctx.textAlign = "right"
  ctx.fillText(right, FACE_W - M, FACE_H - M)
  ctx.textAlign = "left"
}

function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${hour < 12 ? "AM" : "PM"}`
}

function dayLabel(day: number): string {
  return dateOfDay(day).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })
}

export interface FrontState {
  hero: string
  line: string
  address?: string
}

function front(state: FrontState): Face {
  return {
    id: "front",
    spoken: `${state.hero} ${state.line}`,
    draw(ctx, fonts) {
      base(ctx)
      halftoneMark(ctx, FACE_W / 2, 500, 1040, SOFT)
      const width = FACE_W - M * 2
      const size = fitText(ctx, state.hero, fonts.serif, 400, 250, width)
      ctx.font = `400 ${size}px ${fonts.serif}`
      ctx.fillStyle = INK
      ctx.fillText(state.hero, M - size * 0.03, 1130)
      ctx.font = `500 50px ${fonts.sans}`
      ctx.fillStyle = SOFT
      wrap(ctx, state.line, width).forEach((text, i) => ctx.fillText(text, M, 1226 + i * 68))
      footer(ctx, fonts, state.address ? shortAddress(state.address) : "", `Wrapped ${YEAR}`)
    },
  }
}

// The back before a wallet is read: only the mark, etched.
function blankBack(): Face {
  return {
    id: "back",
    spoken: "The back of the card is blank until a wallet is read.",
    draw(ctx, fonts) {
      base(ctx)
      mark(ctx, FACE_W / 2, FACE_H / 2 - 40, 900, ENGRAVE)
      footer(ctx, fonts, "Hyperliquid", String(YEAR))
    },
  }
}

/** The card before any figures: a line on the front, a blank back. */
export function blankFaces(line: string, address?: string): Face[] {
  return [front({ hero: String(YEAR), line, address }), blankBack()]
}

/** One card, two sides: the year's volume on the front, everything else on the back. */
export function buildFaces(stats: WrappedStats): Face[] {
  const finish = finishFor(stats.volume)
  const rows: [string, string][] = [
    ["Trades", stats.trades.toLocaleString("en-US")],
    stats.yearPnl !== null ? [`Profit in ${YEAR}`, formatMoney(stats.yearPnl, true)] : ["Realized after fees", formatMoney(stats.realizedPnl, true)],
  ]
  if (stats.markets[0]) rows.push(["Top market", stats.markets[0].name])
  rows.push(["Days traded", String(stats.activeDays)])
  if (stats.bestDay) rows.push(["Best day", dayLabel(stats.bestDay.day)])
  rows.push(["Busiest hour", hourLabel(stats.busiestHour)])
  if (stats.longShare !== null) {
    const long = stats.longShare >= 0.5
    rows.push(["Lean", `${Math.round((long ? stats.longShare : 1 - stats.longShare) * 100)}% ${long ? "long" : "short"}`])
  }
  const pnl = stats.cumulativePnl.slice(Math.max(0, stats.dailyTrades.findIndex((n) => n > 0)))

  const back: Face = {
    id: "back",
    spoken: `${rows.map(([label, value]) => `${label}, ${value}.`).join(" ")} Finish, ${finish.name}.`,
    draw(ctx, fonts) {
      base(ctx)
      const width = FACE_W - M * 2
      // realized profit through the year, etched across the top
      curve(ctx, pnl, { x: M, y: 130, w: width, h: 330 })
      const top = 560
      const rowH = 122
      rows.forEach(([label, value], i) => {
        const y = top + i * rowH
        ctx.fillStyle = ENGRAVE
        ctx.fillRect(M, y, width, 2)
        ctx.font = `500 40px ${fonts.sans}`
        ctx.fillText(label, M, y + 80)
        const size = fitText(ctx, value, fonts.serif, 400, 72, width - 440)
        ctx.font = `400 ${size}px ${fonts.serif}`
        ctx.fillStyle = INK
        ctx.textAlign = "right"
        ctx.fillText(value, FACE_W - M, y + 86)
        ctx.textAlign = "left"
      })
      ctx.fillStyle = ENGRAVE
      ctx.fillRect(M, top + rows.length * rowH, width, 2)
      mark(ctx, M + 40, FACE_H - M - 15, 112, SOFT)
      ctx.font = `500 42px ${fonts.sans}`
      ctx.fillStyle = ENGRAVE
      ctx.fillText(finish.name, M + 104, FACE_H - M)
      ctx.textAlign = "right"
      ctx.fillText(shortAddress(stats.address), FACE_W - M, FACE_H - M)
      ctx.textAlign = "left"
    },
  }

  return [
    front({
      hero: formatMoney(stats.volume),
      // A wallet with more fills than the API keeps cannot claim the whole year.
      line: stats.truncated ? "traded in the fills the API still keeps." : `traded on Hyperliquid in ${YEAR}.`,
      address: stats.address,
    }),
    back,
  ]
}

// The words each story face stands in front of on the page.
export interface StoryFace extends Face {
  word: string
}

/** The year in five faces of one plate: volume, trades, the top market, profit, and the full record. */
export function storyFaces(stats: WrappedStats): StoryFace[] {
  const [volume, back] = buildFaces(stats)
  const width = FACE_W - M * 2
  const address = shortAddress(stats.address)
  const pnlValue = stats.yearPnl ?? stats.realizedPnl
  const pnlLine = stats.yearPnl !== null ? `made in ${YEAR}, funding included.` : "realized after fees."
  const pnl = stats.cumulativePnl.slice(Math.max(0, stats.dailyTrades.findIndex((n) => n > 0)))
  const top = stats.markets.slice(0, 5)
  const tradesText = stats.trades.toLocaleString("en-US")
  const tradesLine = stats.trades === 1 ? "trade, settled onchain." : "trades, every one settled onchain."

  const trades: Face = {
    id: "trades",
    spoken: `${tradesText} ${tradesLine}`,
    draw(ctx, fonts) {
      base(ctx)
      const size = fitText(ctx, tradesText, fonts.serif, 400, 250, width)
      ctx.font = `400 ${size}px ${fonts.serif}`
      ctx.fillStyle = INK
      ctx.fillText(tradesText, M - size * 0.03, 350)
      ctx.font = `500 50px ${fonts.sans}`
      ctx.fillStyle = SOFT
      ctx.fillText(tradesLine, M, 446)
      // every week of the year as a slot cut into the plate; the busiest one is inlaid
      const weeks = stats.weeklyTrades
      const hi = Math.max(...weeks, 1)
      const peak = weeks.indexOf(hi)
      const slot = width / weeks.length
      const floor = FACE_H - M - 120
      weeks.forEach((n, i) => {
        const h = n > 0 ? 26 + Math.sqrt(n / hi) * 760 : 10
        ctx.fillStyle = i === peak ? INK : ENGRAVE
        ctx.beginPath()
        ctx.roundRect(M + i * slot + 2.5, floor - h, slot - 5, h, 5)
        ctx.fill()
      })
      footer(ctx, fonts, address, `Wrapped ${YEAR}`)
    },
  }

  const market: Face = {
    id: "market",
    spoken: `${top[0]?.name ?? ""} was the market you traded most.`,
    draw(ctx, fonts) {
      base(ctx)
      const name = top[0]?.name ?? ""
      const size = fitText(ctx, name, fonts.serif, 400, 300, width)
      ctx.font = `400 ${size}px ${fonts.serif}`
      ctx.fillStyle = INK
      ctx.fillText(name, M - size * 0.03, 420)
      ctx.font = `500 50px ${fonts.sans}`
      ctx.fillStyle = SOFT
      ctx.fillText(stats.marketCount > 1 ? "was the market you traded most." : "was the one market you traded.", M, 516)
      // the five largest markets, each a channel filled as far as its share of the volume
      const rowH = 150
      const y0 = 700
      top.forEach((m, i) => {
        const y = y0 + i * rowH
        ctx.fillStyle = ENGRAVE
        ctx.beginPath()
        ctx.roundRect(M, y + 78, width, 14, 7)
        ctx.fill()
        ctx.fillStyle = i === 0 ? INK : SOFT
        ctx.beginPath()
        ctx.roundRect(M, y + 78, Math.max(14, width * m.share), 14, 7)
        ctx.fill()
        ctx.font = `500 46px ${fonts.sans}`
        ctx.fillStyle = i === 0 ? INK : ENGRAVE
        ctx.fillText(m.name, M, y + 50)
        ctx.textAlign = "right"
        ctx.fillText(`${Math.max(1, Math.round(m.share * 100))}%`, FACE_W - M, y + 50)
        ctx.textAlign = "left"
      })
      footer(ctx, fonts, address, `Wrapped ${YEAR}`)
    },
  }

  const profit: Face = {
    id: "profit",
    spoken: `${formatMoney(pnlValue, true)} ${pnlLine}`,
    draw(ctx, fonts) {
      base(ctx)
      curve(ctx, pnl, { x: M, y: 150, w: width, h: 700 })
      const text = formatMoney(pnlValue, true)
      const size = fitText(ctx, text, fonts.serif, 400, 250, width)
      ctx.font = `400 ${size}px ${fonts.serif}`
      ctx.fillStyle = INK
      ctx.fillText(text, M - size * 0.03, 1190)
      ctx.font = `500 50px ${fonts.sans}`
      ctx.fillStyle = SOFT
      ctx.fillText(pnlLine, M, 1286)
      footer(ctx, fonts, address, `Wrapped ${YEAR}`)
    },
  }

  return [
    { ...volume, id: "volume", word: "Volume" },
    { ...trades, word: "Trades" },
    { ...market, word: top[0]?.name ?? "Markets" },
    { ...profit, word: pnlValue < 0 ? "Loss" : "Profit" },
    { ...back, id: "record", word: String(YEAR) },
  ]
}
