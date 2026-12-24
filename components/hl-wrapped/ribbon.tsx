"use client"

import { useEffect, useMemo, useRef } from "react"
import type { MarketShare } from "@/lib/hyperliquid/wrapped"
import { CARD_H, CARD_W, CardBack, CardFront } from "./market-card"

// One world and one camera. The wallet's markets are cards on a ribbon. The
// ribbon turns, unwinds into a row, the row lifts into the year's profit, and
// the same cards gather into a deck. Nothing is cut: the same objects move.
//
// scene 0  the whole ribbon, wide
// scene 1  close along the ribbon
// scene 2  the row, largest market in the middle
// scene 3  the row lifted by profit, market by market
// scene 4  the deck, behind the one card that is kept

export const LAST_SCENE = 4
const P = 1100 // perspective, css px
const R = 330 // ribbon radius
const DTH = 33 // degrees between neighbours on the ribbon
const PITCH = 25 // rise per card
const GAP = 186 // spacing in the row
const MAX_CARDS = 24
const BLANK_CARDS = 16

interface Cam {
  d: number
  yaw: number
  pitch: number
  roll: number
  tz: number
  ap: number // aperture: how fast things blur away from the focus plane
}

const CAMS: Cam[] = [
  { d: 2150, yaw: -18, pitch: -11, roll: -7, tz: 0, ap: 0.5 },
  { d: 560, yaw: -34, pitch: 9, roll: 11, tz: R * 0.9, ap: 1.3 },
  { d: 1050, yaw: -10, pitch: 6, roll: 2, tz: 0, ap: 0.9 },
  { d: 1200, yaw: 8, pitch: 3, roll: 0, tz: 0, ap: 0.6 },
  { d: P / 1.9, yaw: 0, pitch: 0, roll: 0, tz: 0, ap: 0 },
]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

interface RibbonProps {
  markets: MarketShare[] | null // null before a wallet is read: the cards show only the mark
  scene: number
  hurry: boolean // spin faster while fills are being read
  scale: number
}

export function Ribbon({ markets, scene, hurry, scale }: RibbonProps) {
  const cards = useMemo(() => (markets ? markets.slice(0, MAX_CARDS) : null), [markets])
  const count = cards ? cards.length : BLANK_CARDS
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const stageRef = useRef<HTMLDivElement>(null)
  const live = useRef({ scene, hurry, count, lifts: [] as number[] })

  // how far each card rises or sinks in the profit scene, on a square root scale
  const lifts = useMemo(() => {
    if (!cards) return []
    const top = Math.max(...cards.map((m) => Math.abs(m.pnl)), 1e-9)
    return cards.map((m) => Math.sign(m.pnl) * Math.sqrt(Math.abs(m.pnl) / top) * 150)
  }, [cards])
  live.current = { scene, hurry, count, lifts }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const s = { prog: live.current.scene, v: 0, spin: 0, spinV: 14, px: 0, py: 0, tx: 0, ty: 0, dragX: 0, dragging: false }

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect()
      s.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      s.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1
      if (s.dragging) {
        s.spinV = (e.clientX - s.dragX) * 6
        s.spin += (e.clientX - s.dragX) * 0.35
        s.dragX = e.clientX
      }
    }
    const onDown = (e: PointerEvent) => {
      s.dragging = true
      s.dragX = e.clientX
    }
    const onUp = () => (s.dragging = false)
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerdown", onDown)
    window.addEventListener("pointerup", onUp)

    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) {
        last = now
        return
      }
      let dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { scene: target, hurry: fast, count: n, lifts: lift } = live.current

      if (reduced) {
        s.prog = target
      } else {
        // one soft spring carries the camera and every card from scene to scene
        while (dt > 0) {
          const h = Math.min(dt, 1 / 120)
          s.v += (26 * (target - s.prog) - 10.5 * s.v) * h
          s.prog += s.v * h
          dt -= h
        }
        const step = Math.min(0.05, (now - last + 16) / 1000)
        // the ribbon only turns while it is still a ribbon
        const cruise = (fast ? 90 : 14) * (s.prog < 1.02 ? 1 : 0)
        if (!s.dragging) s.spinV += (cruise - s.spinV) * 0.03
        if (s.prog < 1.02 && !s.dragging) s.spin += s.spinV * step
        s.px += (s.tx - s.px) * 0.06
        s.py += (s.ty - s.py) * 0.06
      }

      const prog = Math.max(0, Math.min(LAST_SCENE, s.prog))
      const a = Math.min(LAST_SCENE - 1, Math.floor(prog))
      const t = ease(prog - a)
      const A = CAMS[a]
      const B = CAMS[a + 1]
      const still = ease(prog - 3) // the pointer stops moving the camera as the deck forms
      const cam = {
        d: mix(A.d, B.d, t),
        yaw: mix(A.yaw, B.yaw, t) + s.px * 5 * (1 - still),
        pitch: mix(A.pitch, B.pitch, t) - s.py * 3.5 * (1 - still),
        roll: mix(A.roll, B.roll, t),
        tz: mix(A.tz, B.tz, t),
        ap: mix(A.ap, B.ap, t),
      }
      const view = new DOMMatrix()
        .translateSelf(0, 0, P - cam.d)
        .rotateAxisAngleSelf(0, 0, 1, cam.roll)
        .rotateAxisAngleSelf(1, 0, 0, cam.pitch)
        .rotateAxisAngleSelf(0, 1, 0, cam.yaw)
        .translateSelf(0, 0, -cam.tz)

      const liftAmount = ease(prog - 2) * (1 - ease((prog - 3) * 2))
      const fan = ease((prog - 3.45) * 2)
      const centre = Math.floor(n / 2)

      for (let i = 0; i < n; i++) {
        const el = refs.current[i]
        if (!el) continue
        // rank 0 is the largest market; in the row it sits in the middle and the rest fall away to both sides
        const slot = i === 0 ? 0 : i % 2 === 1 ? (i + 1) / 2 : -i / 2
        const order = slot + centre // position along the ribbon

        const th = order * DTH + s.spin
        const unwind = ease((prog - 1) * 1.5 - (order / n) * 0.5)
        const gather = ease((prog - 3) * 1.7 - (i / n) * 0.7)

        const rowX = slot * GAP
        let x = mix(R * Math.sin((th * Math.PI) / 180), rowX, unwind)
        let y = mix((order - (n - 1) / 2) * PITCH, -(lift[i] ?? 0) * liftAmount, unwind)
        let z = mix(R * Math.cos((th * Math.PI) / 180), -rowX * rowX * 0.00022, unwind)
        let turn = mix(wrap(th), -slot * 2.2, unwind)
        let lean = mix(7, 0, unwind)

        // the deck: every card tucks into one stack, which then fades so the kept card stands alone
        const depth = Math.min(i, 7)
        x = mix(x, depth * 9 * fan, gather)
        y = mix(y, -depth * 7 * fan, gather)
        z = mix(z, -18 - i * 7, gather)
        // the deck turns its back, so only the mark shows behind the clear card
        turn = mix(turn, 180 * fan, gather)
        lean = mix(lean, 0, gather)

        const m = view.translate(x, y, z).rotateAxisAngleSelf(0, 1, 0, turn).rotateAxisAngleSelf(0, 0, 1, lean)
        const facing = m.m33 >= 0
        if (!facing) m.rotateAxisAngleSelf(0, 1, 0, 180) // show the back the right way round, never mirrored
        const dist = P - m.m43
        if (dist < 60) {
          el.style.visibility = "hidden"
          continue
        }
        const blur = Math.min(7, (Math.abs(dist - cam.d) / 170) * cam.ap)
        const far = clamp01(1.35 - Math.abs(rowX) / 1250) // the ends of the row fall away into the dark
        const kept = i > 0 && i < 8 ? 1 : 1 - fan // the top card gives way to the one card that is kept
        el.style.visibility = "visible"
        el.style.transform = m.toString()
        el.style.zIndex = String(Math.round(100000 - dist * 10))
        el.style.opacity = String(mix(1, far, unwind) * mix(1, kept * (1 - fan), gather))
        el.style.filter = blur > 0.6 ? `blur(${(Math.round(blur * 2) / 2).toFixed(1)}px)` : ""
        el.style.setProperty("--sheen", (0.5 + m.m31 * 0.9).toFixed(3))
        const front = el.firstElementChild as HTMLElement
        const back = el.lastElementChild as HTMLElement
        front.style.display = facing ? "" : "none"
        back.style.display = facing ? "none" : ""
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
    }
  }, [])

  return (
    <div ref={stageRef} aria-hidden className="absolute inset-0 touch-pan-y select-none">
      <div className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transform: `scale(${scale})` }}>
        {/* the one light in the world: it sits behind the cards, so they stand in front of it as dark glass */}
        <div
          className="hlw-light absolute"
          style={{
            width: 1500,
            height: 1100,
            left: -750,
            top: -550,
            background:
              "radial-gradient(closest-side, rgba(151,252,228,0.30) 0%, rgba(80,210,193,0.17) 26%, rgba(22,96,86,0.10) 52%, rgba(3,33,28,0) 100%)",
          }}
        />
        <div style={{ perspective: P, perspectiveOrigin: "0 0" }}>
          {Array.from({ length: count }, (_, i) => (
            <div
              key={cards ? `m-${cards[i].name}` : `b-${i}`}
              ref={(el) => {
                refs.current[i] = el
              }}
              className="absolute"
              style={{ width: CARD_W, height: CARD_H, left: -CARD_W / 2, top: -CARD_H / 2, visibility: "hidden", willChange: "transform" }}
            >
              <div className="absolute inset-0">{cards ? <CardFront market={cards[i]} index={i} /> : <CardBack index={i + 3} />}</div>
              <div className="absolute inset-0" style={{ display: "none" }}>
                <CardBack index={i} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
