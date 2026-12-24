"use client"

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"
import { FACE_H, FACE_W, type Face, type FaceFonts } from "./faces"
import { type PlateLook, type PlateRenderer, createPlateRenderer } from "./metal-renderer"

// One clear metal plate with a front and a back. Drag or flick to turn it over,
// tap to flip it, tilt it with the pointer (or the phone) to move the light.
// The plate is see-through, so a light drifting behind it shows through the
// body, and each side shows faintly, mirrored, through the other.

const RADIUS = 22
const TILT = 11 // degrees at the edge of the card
const TURN = { stiffness: 170, damping: 20 }
const LEAN = { stiffness: 240, damping: 26 }
const FLING = 0.16
const SLOP = 6

export interface MetalCardHandle {
  toBlob(): Promise<Blob | null>
}

interface MetalCardProps {
  faces: Face[]
  look: PlateLook
  fonts: FaceFonts
  /** Change this to send the card through one full turn that settles on its front. */
  mintKey?: string | number
  /** Widest the card may be drawn, in css px. */
  maxWidth?: number
}

const mod = (n: number, m: number) => ((n % m) + m) % m
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

interface Spring {
  p: number
  v: number
  target: number
}

function step(s: Spring, k: { stiffness: number; damping: number }, h: number) {
  s.v += (k.stiffness * (s.target - s.p) - k.damping * s.v) * h
  s.p += s.v * h
}

// Plain painter for browsers without WebGL2: same masks, flat colours.
function paintFlat(canvas: HTMLCanvasElement, face: HTMLCanvasElement, look: PlateLook) {
  const ctx = canvas.getContext("2d")
  const src = face.getContext("2d")
  if (!ctx || !src) return
  canvas.width = FACE_W / 2
  canvas.height = FACE_H / 2
  const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16))
  const tint = hex(look.tint)
  const ink = hex(look.ink)
  const soft = hex(look.inkSoft)
  const data = src.getImageData(0, 0, FACE_W, FACE_H)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255
    const g = px[i + 1] / 255
    const b = px[i + 2] / 255
    for (let c = 0; c < 3; c++) {
      let v = tint[c] * 0.5 * (1 - r * 0.6)
      v = v * (1 - g) + soft[c] * g
      v = v * (1 - b) + ink[c] * b
      px[i + c] = v
    }
    px[i + 3] = 255
  }
  const tmp = document.createElement("canvas")
  tmp.width = FACE_W
  tmp.height = FACE_H
  tmp.getContext("2d")?.putImageData(data, 0, 0)
  ctx.drawImage(tmp, 0, 0, canvas.width, canvas.height)
}

export const MetalCard = forwardRef<MetalCardHandle, MetalCardProps>(function MetalCard(
  { faces, look, fonts, mintKey, maxWidth = 340 },
  ref,
) {
  const stageRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const orbRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<PlateRenderer | null>(null)
  const flatRef = useRef(false)

  const facesRef = useRef(faces)
  const lookRef = useRef(look)
  const fontsRef = useRef(fonts)
  const cacheRef = useRef(new Map<number, HTMLCanvasElement>())
  const shownRef = useRef(-1)
  const sizeRef = useRef({ w: 340, h: 510 })
  const [size, setSize] = useState({ w: 340, h: 510 })
  const [active, setActive] = useState(0)

  const sim = useRef({
    turn: { p: 0, v: 0, target: 0 } as Spring,
    tx: { p: 14, v: 0, target: 0 } as Spring,
    ty: { p: -26, v: 0, target: 0 } as Spring,
    glare: 0,
    glareTarget: 0,
    px: 0,
    py: 0,
    presence: 0,
    dragging: false,
    reduced: false,
  })

  const faceCanvas = useCallback((index: number) => {
    const cache = cacheRef.current
    let canvas = cache.get(index)
    if (!canvas) {
      canvas = document.createElement("canvas")
      canvas.width = FACE_W
      canvas.height = FACE_H
      const ctx = canvas.getContext("2d", { willReadFrequently: flatRef.current })
      if (ctx) facesRef.current[index]?.draw(ctx, fontsRef.current)
      cache.set(index, canvas)
    }
    return canvas
  }, [])

  // New faces, look or fonts: recut everything.
  useEffect(() => {
    facesRef.current = faces
    lookRef.current = look
    fontsRef.current = fonts
    cacheRef.current.clear()
    shownRef.current = -1
    rendererRef.current?.setLook(look)
  }, [faces, look, fonts])

  // Faces are drawn with web fonts, so recut once they have arrived.
  useEffect(() => {
    let alive = true
    const wanted = [`500 50px ${fonts.sans}`, `400 250px ${fonts.serif}`]
    const recut = () => {
      if (!alive) return
      cacheRef.current.clear()
      shownRef.current = -1
    }
    // If a font fails to load the faces keep the fallback they were drawn with.
    Promise.all(wanted.map((f) => document.fonts.load(f, "0123 Hyperliquid $"))).then(recut, recut)
    return () => {
      alive = false
    }
  }, [fonts])

  // A new card arrives with one full turn that settles on the cover.
  const firstMint = useRef(true)
  useEffect(() => {
    if (firstMint.current) {
      firstMint.current = false
      return
    }
    const s = sim.current
    s.turn.target = 0
    s.turn.p = s.reduced ? 0 : -360
    s.turn.v = 0
  }, [mintKey])

  // Fit the card to the space it is given.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const fit = () => {
      const w = Math.round(clamp(stage.clientWidth, 150, maxWidth))
      const next = { w, h: Math.round(w * 1.5) }
      sizeRef.current = next
      setSize((prev) => (prev.w === next.w ? prev : next))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [maxWidth])

  // Renderer and the frame loop.
  useEffect(() => {
    const canvas = canvasRef.current
    const body = bodyRef.current
    if (!canvas || !body) return
    const renderer = createPlateRenderer(canvas, RADIUS)
    rendererRef.current = renderer
    flatRef.current = !renderer
    renderer?.setLook(lookRef.current)

    const s = sim.current
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    s.reduced = media.matches
    const onMedia = () => (s.reduced = media.matches)
    media.addEventListener("change", onMedia)
    if (s.reduced) {
      s.tx.p = 0
      s.ty.p = 0
      s.presence = 1
    }

    let raf = 0
    let last = performance.now()
    const start = last
    let lastSize = ""

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) {
        last = now
        return
      }
      let dt = Math.min(0.05, (now - last) / 1000)
      last = now

      if (s.reduced) {
        s.turn.p = s.turn.target
        s.turn.v = 0
        s.tx.p = s.tx.target
        s.ty.p = s.ty.target
        s.presence = 1
      } else {
        while (dt > 0) {
          const h = Math.min(dt, 1 / 120)
          if (!s.dragging) step(s.turn, TURN, h)
          step(s.tx, LEAN, h)
          step(s.ty, LEAN, h)
          dt -= h
        }
        s.presence = Math.min(1, s.presence + 1 / 40)
      }
      s.glare += (s.glareTarget - s.glare) * 0.12

      const total = Math.max(1, facesRef.current.length)
      const half = Math.round(s.turn.p / 180)
      const lean = s.turn.p - half * 180 // -90..90, edge on at the ends
      const index = mod(half, total)
      const { w, h } = sizeRef.current
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const key = `${w}x${h}@${dpr}`

      if (index !== shownRef.current) {
        shownRef.current = index
        const face = faceCanvas(index)
        if (renderer) renderer.setFaces(face, faceCanvas(mod(index + 1, total)))
        else paintFlat(canvas, face, lookRef.current)
        setActive(index)
      }
      if (renderer && key !== lastSize) {
        lastSize = key
        renderer.resize(w, h, dpr)
      }

      const t = (now - start) / 1000
      const driftX = s.reduced ? 0 : Math.sin(t * 0.55) * 0.14
      const driftY = s.reduced ? 0 : Math.cos(t * 0.4) * 0.1
      // at rest the card sways a few degrees, so the light is never still
      const rotateY = lean + s.ty.p + driftX * 22
      const rotateX = s.tx.p + driftY * 18

      renderer?.draw({
        rotateX,
        rotateY,
        lightX: driftX + s.ty.p / 30,
        lightY: driftY + s.tx.p / 30,
        pointerX: s.px,
        pointerY: s.py,
        glare: s.glare,
      })

      const ease = 1 - Math.pow(1 - s.presence, 3)
      body.style.opacity = String(ease)
      body.style.transform = `translate3d(0, ${(1 - ease) * 18}px, 0) rotateX(${rotateX.toFixed(3)}deg) rotateY(${rotateY.toFixed(3)}deg)`
      const glow = glowRef.current
      if (glow) {
        const facing = Math.abs(Math.cos((lean * Math.PI) / 180))
        glow.style.opacity = String(ease * (0.25 + 0.75 * facing))
        glow.style.transform = `translate3d(${(-s.ty.p * 1.6).toFixed(2)}px, ${(s.tx.p * 1.6).toFixed(2)}px, 0) scaleX(${(0.3 + 0.7 * facing).toFixed(3)})`
      }
      // A light that wanders behind the plate, half hidden by it, to show it is clear.
      const orb = orbRef.current
      if (orb) {
        const ox = s.reduced ? 0.34 : Math.sin(t * 0.23) * 0.46
        const oy = s.reduced ? -0.3 : Math.cos(t * 0.31) * 0.36 - 0.06
        orb.style.opacity = String(ease)
        orb.style.transform = `translate3d(${(ox * w - s.ty.p * 2.4).toFixed(2)}px, ${(oy * h + s.tx.p * 2.4).toFixed(2)}px, 0)`
      }
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      media.removeEventListener("change", onMedia)
      renderer?.dispose()
      rendererRef.current = null
    }
  }, [faceCanvas])

  // Phones: let the card follow the hand when the device reports its tilt.
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return
    const onTilt = (e: DeviceOrientationEvent) => {
      const s = sim.current
      if (s.reduced || e.gamma === null || e.beta === null) return
      s.ty.target = clamp(e.gamma / 2.5, -TILT, TILT)
      s.tx.target = clamp(-(e.beta - 50) / 2.5, -TILT, TILT)
      s.px = s.ty.target / TILT
      s.py = s.tx.target / TILT
      s.glareTarget = 0.6
    }
    window.addEventListener("deviceorientation", onTilt)
    return () => window.removeEventListener("deviceorientation", onTilt)
  }, [])

  const turnBy = useCallback((halves: number) => {
    const s = sim.current
    s.turn.target = Math.round(s.turn.target / 180) * 180 + halves * 180
  }, [])

  const goTo = useCallback(
    (index: number) => {
      const s = sim.current
      const total = Math.max(1, facesRef.current.length)
      const current = mod(Math.round(s.turn.target / 180), total)
      let delta = index - current
      if (delta > total / 2) delta -= total
      if (delta < -total / 2) delta += total
      turnBy(delta)
    },
    [turnBy],
  )

  // Pointer: hover leans the card, a drag turns it, a tap asks for the next face.
  const drag = useRef({ id: -1, x0: 0, base: 0, moved: false, history: [] as { t: number; v: number }[] })

  const lean = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1)
    const s = sim.current
    s.px = nx
    s.py = -ny
    s.glareTarget = 1
    if (!s.reduced && e.pointerType !== "touch") {
      s.ty.target = nx * TILT
      s.tx.target = -ny * TILT
    }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x0: e.clientX, base: sim.current.turn.p, moved: false, history: [] }
    lean(e)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    lean(e)
    const d = drag.current
    if (d.id !== e.pointerId) return
    const dx = e.clientX - d.x0
    if (!d.moved && Math.abs(dx) < SLOP) return
    d.moved = true
    const s = sim.current
    s.dragging = true
    s.turn.p = d.base + (dx / sizeRef.current.w) * 180
    s.turn.v = 0
    const now = performance.now()
    d.history.push({ t: now, v: s.turn.p })
    while (d.history.length > 2 && now - d.history[0].t > 90) d.history.shift()
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    if (d.id !== e.pointerId) return
    d.id = -1
    const s = sim.current
    s.dragging = false
    if (!d.moved) {
      turnBy(1)
    } else {
      const a = d.history[0]
      const b = d.history[d.history.length - 1]
      const fresh = b && performance.now() - b.t < 60 && b.t > a.t
      const velocity = fresh ? ((b.v - a.v) / (b.t - a.t)) * 1000 : 0
      const snap = (deg: number) => Math.round(deg / 180) * 180
      const home = snap(d.base)
      s.turn.target = clamp(snap(s.turn.p + velocity * FLING), home - 180, home + 180)
      s.turn.v = velocity
    }
    if (e.pointerType === "touch") sim.current.glareTarget = 0
  }

  const onPointerLeave = () => {
    const s = sim.current
    s.tx.target = 0
    s.ty.target = 0
    s.glareTarget = 0
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      turnBy(1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      turnBy(-1)
    }
  }

  useImperativeHandle(ref, () => ({
    async toBlob() {
      const canvas = canvasRef.current
      const renderer = rendererRef.current
      if (!canvas) return null
      const { w, h } = sizeRef.current
      const pad = 140
      const out = document.createElement("canvas")
      out.width = FACE_W + pad * 2
      out.height = FACE_H + pad * 2
      const ctx = out.getContext("2d")
      if (!ctx) return null
      ctx.fillStyle = "#000000"
      ctx.fillRect(0, 0, out.width, out.height)
      // the same light that sits behind the card on the page, so the plate reads as clear
      const light = ctx.createRadialGradient(out.width * 0.66, out.height * 0.3, 0, out.width * 0.66, out.height * 0.3, 620)
      light.addColorStop(0, "rgba(151,252,228,0.55)")
      light.addColorStop(0.45, "rgba(80,210,193,0.18)")
      light.addColorStop(1, "rgba(0,0,0,0)")
      ctx.fillStyle = light
      ctx.fillRect(0, 0, out.width, out.height)
      if (renderer) {
        // Render once at print size, straight on, and copy it before the next frame.
        renderer.resize(w, h, FACE_W / w)
        renderer.draw({ rotateX: 5, rotateY: -7, lightX: 0, lightY: 0, pointerX: 0.4, pointerY: 0.5, glare: 0.5 })
        ctx.drawImage(canvas, pad, pad, FACE_W, FACE_H)
        renderer.resize(w, h, Math.min(window.devicePixelRatio || 1, 2))
      } else {
        ctx.drawImage(canvas, pad, pad, FACE_W, FACE_H)
      }
      return new Promise((resolve) => out.toBlob(resolve, "image/png"))
    },
  }))

  const spoken = faces[active]?.spoken ?? ""

  return (
    <div className="flex w-full flex-col items-center">
      <div ref={stageRef} className="flex w-full justify-center" style={{ perspective: "1100px" }}>
        <div className="relative" style={{ width: size.w, height: size.h }}>
          <div
            ref={glowRef}
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              inset: "-18% -30%",
              background: "radial-gradient(closest-side, rgba(80,210,193,0.30), rgba(3,33,28,0.22) 55%, rgba(0,0,0,0) 100%)",
              filter: "blur(28px)",
              opacity: 0,
            }}
          />
          <div
            ref={orbRef}
            aria-hidden
            className="pointer-events-none absolute rounded-full"
            style={{
              left: "50%",
              top: "50%",
              width: size.w * 0.62,
              height: size.w * 0.62,
              margin: `${-size.w * 0.31}px 0 0 ${-size.w * 0.31}px`,
              background: "radial-gradient(closest-side, rgba(151,252,228,0.85), rgba(80,210,193,0.35) 45%, rgba(0,0,0,0) 100%)",
              filter: "blur(14px)",
              opacity: 0,
            }}
          />
          <div
            ref={bodyRef}
            role="button"
            tabIndex={0}
            aria-label="Your Wrapped card. Press Enter or the arrow keys to turn it over."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerLeave}
            onKeyDown={onKeyDown}
            className="absolute inset-0 cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[#97FCE4] focus-visible:ring-offset-4 focus-visible:ring-offset-black"
            style={{ borderRadius: RADIUS, opacity: 0, willChange: "transform" }}
          >
            <canvas
              ref={canvasRef}
              className="block h-full w-full"
              style={{ borderRadius: RADIUS }}
            />
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>

      {faces.length > 1 && (
        <div className="mt-4 flex items-center gap-1">
          {faces.map((face, i) => (
            <button
              key={face.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={i === 0 ? "Front of the card" : "Back of the card"}
              aria-current={i === active}
              className="group flex h-8 w-6 items-center justify-center outline-none"
            >
              <span
                className={`block h-[3px] rounded-full transition-all duration-300 group-focus-visible:bg-[#EAFBF7] ${
                  i === active ? "w-5 bg-[#97FCE4]" : "w-2.5 bg-[#EAFBF7]/30 group-hover:bg-[#EAFBF7]/60"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
})
