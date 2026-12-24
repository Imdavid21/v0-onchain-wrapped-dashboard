// Paints the summary card as an image to save or share. Same figures as the
// last scene, drawn by hand so no screenshot library is needed.

import { type TraderType, type WrappedStats, YEAR, formatMoney, hourLabel, shortAddress } from "@/lib/hyperliquid/wrapped"
import { MARK } from "./story"

const W = 1080
const H = 1350

export function summaryImage(stats: WrappedStats, type: TraderType, sans: string, hidden: boolean): Promise<Blob | null> {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return Promise.resolve(null)
  const money = (v: number, signed = false) => (hidden ? "$•••" : formatMoney(v, signed))

  // the room: black, with the horizon light low behind the card
  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, W, H)
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0.3, "rgba(3,33,28,0)")
  sky.addColorStop(0.72, "rgba(3,33,28,0.9)")
  sky.addColorStop(0.84, "rgba(80,210,193,0.75)")
  sky.addColorStop(0.89, "rgba(234,251,247,0.95)")
  sky.addColorStop(0.915, "rgba(0,0,0,1)")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  // the card and its lit rim
  const x = 90
  const y = 90
  const w = W - 180
  const h = H - 180
  ctx.save()
  ctx.shadowColor = "rgba(151,252,228,0.8)"
  ctx.shadowBlur = 60
  ctx.fillStyle = "#97FCE4"
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 52)
  ctx.fill()
  ctx.restore()
  const body = ctx.createLinearGradient(0, y, 0, y + h)
  body.addColorStop(0, "#0c1413")
  body.addColorStop(0.3, "#050807")
  body.addColorStop(1, "#030504")
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 49)
  ctx.fill()

  const pad = 56
  const left = x + pad
  const inner = w - pad * 2
  const text = (value: string, tx: number, ty: number, size: number, color: string, weight = 400, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px ${sans}`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, tx, ty)
  }
  const fit = (value: string, tx: number, ty: number, size: number, max: number, color: string) => {
    let s = size
    for (; s > 20; s -= 2) {
      ctx.font = `400 ${s}px ${sans}`
      if (ctx.measureText(value).width <= max) break
    }
    text(value, tx, ty, s, color)
  }

  // header
  text(`HYPERLIQUID WRAPPED ${YEAR}`, left, y + 96, 22, "#EAFBF7", 600)
  ctx.save()
  ctx.translate(x + w - pad - 130, y + 30)
  ctx.scale(0.72, 0.72)
  const markFill = ctx.createLinearGradient(25, 50, 175, 150)
  markFill.addColorStop(0, "#50D2C1")
  markFill.addColorStop(1, "#EAFBF7")
  ctx.fillStyle = markFill
  ctx.shadowColor = "rgba(80,210,193,0.6)"
  ctx.shadowBlur = 40
  ctx.fill(new Path2D(MARK))
  ctx.restore()

  const tile = (tx: number, ty: number, tw: number, th: number, label: string, fill?: CanvasGradient) => {
    ctx.fillStyle = fill ?? "#070b0a"
    ctx.beginPath()
    ctx.roundRect(tx, ty, tw, th, 26)
    ctx.fill()
    ctx.strokeStyle = "rgba(234,251,247,0.12)"
    ctx.lineWidth = 2
    ctx.stroke()
    text(label, tx + 26, ty + 48, 22, "rgba(234,251,247,0.55)")
  }
  const gap = 16
  let top = y + 170

  // trader type and volume
  const wide = Math.round((inner - gap) * 0.66)
  const glow = ctx.createRadialGradient(left + wide * 0.8, top + 370, 0, left + wide * 0.8, top + 370, 420)
  glow.addColorStop(0, "rgba(234,251,247,0.95)")
  glow.addColorStop(0.22, "rgba(151,252,228,0.75)")
  glow.addColorStop(0.5, "rgba(80,210,193,0.35)")
  glow.addColorStop(0.8, "rgba(3,33,28,0.8)")
  glow.addColorStop(1, "#050908")
  tile(left, top, wide, 320, "Your trader type", glow)
  const words = type.name.split(" ")
  ;[words.slice(0, 2).join(" "), words.slice(2).join(" ")].forEach((line, i) => text(line, left + 26, top + 124 + i * 64, 58, "#FFFFFF"))
  const narrow = inner - wide - gap
  const nx = left + wide + gap
  tile(nx, top, narrow, 320, "Traded")
  fit(money(stats.volume), nx + 26, top + 104, 44, narrow - 52, "#FFFFFF")
  const max = Math.max(...stats.monthlyVolume, 1)
  const bw = (narrow - 52 - 11 * 6) / 12
  stats.monthlyVolume.forEach((v, m) => {
    const bh = Math.max(6, (v / max) * 150)
    ctx.fillStyle = v > 0 ? "#97FCE4" : "rgba(151,252,228,0.25)"
    for (let s = 0; s < bh; s += 8) ctx.fillRect(nx + 26 + m * (bw + 6), top + 290 - s - 4, bw, 4)
  })
  top += 320 + gap

  // profit and best close
  const half = (inner - gap) / 2
  const up = stats.realizedPnl >= 0
  tile(left, top, half, 200, "Year PnL")
  fit(money(stats.realizedPnl, true), left + 26, top + 152, 60, half - 52, up ? "#97FCE4" : "#FFFFFF")
  tile(left + half + gap, top, half, 200, "Best close")
  fit(stats.bestTrade ? money(stats.bestTrade.pnl, true) : "None yet", left + half + gap + 26, top + 152, 60, half - 52, "#97FCE4")
  top += 200 + gap

  // three small facts
  const third = (inner - gap * 2) / 3
  const facts: [string, string][] = [
    ["Top market", stats.markets[0]?.name ?? ""],
    ["Days traded", String(stats.activeDays)],
    ["Busiest hour", hourLabel(stats.busiestHour)],
  ]
  facts.forEach(([label, value], i) => {
    const tx = left + i * (third + gap)
    tile(tx, top, third, 170, label)
    fit(value, tx + 26, top + 130, 44, third - 52, "#FFFFFF")
  })
  top += 170 + 56

  text(shortAddress(stats.address), left, top, 24, "rgba(234,251,247,0.7)")
  text("Community project, not an official Hyperliquid product.", left, y + h - 86, 20, "rgba(234,251,247,0.45)")
  text("Realized profit, after trading fees and before funding.", left, y + h - 54, 20, "rgba(234,251,247,0.45)")

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"))
}
