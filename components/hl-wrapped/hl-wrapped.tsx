"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { type WrappedStats, WrappedError, YEAR, FINISHES, finishFor, isAddress, loadWrapped } from "@/lib/hyperliquid/wrapped"
import { type FaceFonts, blankFaces, storyFaces } from "./faces"
import { MetalCard, type MetalCardHandle, type Pose } from "./metal-card"

// One metal plate, from the first second to the last. Each scene is a different
// way of holding it, and a different face of the year cut into it.

type Status =
  | { kind: "idle" }
  | { kind: "loading"; address: string; count: number }
  | { kind: "ready"; stats: WrappedStats }
  | { kind: "error"; message: string }

const LAST_SCENE = 4
const MARK =
  "M175.11589,99.27891c0,49.46366-30.3687,65.33789-46.47302,51.30413-13.11357-11.5031-17.02471-35.88989-36.81018-38.42055-25.07698-2.99085-27.37764,30.36839-43.94216,30.36839-19.3254,0-23.00642-27.83773-23.00642-42.33179,0-14.72405,4.14115-34.73961,20.47565-34.73961,19.09528,0,20.24566,28.75802,44.17226,27.14754,23.69661-1.61047,24.1567-31.51877,39.80103-44.17224,13.57335-11.27313,45.78283.69019,45.78283,50.84413Z"

const longDate = (time: number) =>
  new Date(time).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })

// How the plate is held in each scene: upright, close and tipped back along its length,
// swung aside, laid over on its corner, then upright again to be turned by hand.
const HOLDS: Omit<Pose, "x" | "y">[] = [
  { rx: 5, ry: -9, rz: -2, scale: 1 },
  { rx: 50, ry: 0, rz: -15, scale: 1.5 },
  { rx: -7, ry: 24, rz: 4, scale: 1.14 },
  { rx: 40, ry: -6, rz: 17, scale: 1.36 },
  { rx: 0, ry: 0, rz: 0, scale: 1 },
]

export function HlWrapped({ fonts }: { fonts: FaceFonts }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const queryAddress = params.get("address") ?? ""

  const [input, setInput] = useState(queryAddress)
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [scene, setScene] = useState(0)
  const [note, setNote] = useState("")
  const [room, setRoom] = useState({ w: 1440, h: 810, wide: true })
  const rootRef = useRef<HTMLElement>(null)
  const cardRef = useRef<MetalCardHandle>(null)

  // The address in the link is the source of truth, so a card can be shared.
  useEffect(() => {
    setScene(0)
    if (!queryAddress) {
      setStatus({ kind: "idle" })
      return
    }
    setInput(queryAddress)
    if (!isAddress(queryAddress)) {
      setStatus({ kind: "error", message: "That is not a wallet address." })
      return
    }
    const controller = new AbortController()
    setStatus({ kind: "loading", address: queryAddress, count: 0 })
    loadWrapped(queryAddress, (count) => setStatus({ kind: "loading", address: queryAddress, count }), controller.signal)
      .then((stats) => setStatus({ kind: "ready", stats }))
      .catch((err) => {
        if (controller.signal.aborted) return
        const message =
          err instanceof WrappedError && err.kind !== "network"
            ? err.message
            : "Hyperliquid did not answer. Please try again in a moment."
        setStatus({ kind: "error", message })
      })
    return () => controller.abort()
  }, [queryAddress])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => setRoom({ w: root.clientWidth, h: root.clientHeight, wide: root.clientWidth >= 900 })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const stats = status.kind === "ready" ? status.stats : null
  const loading = status.kind === "loading"
  const go = useCallback((delta: number) => setScene((s) => Math.max(0, Math.min(LAST_SCENE, s + delta))), [])

  useEffect(() => {
    if (!stats) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, [role=button]")) return
      if (e.key === "ArrowRight") go(1)
      else if (e.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stats, go])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = input.trim()
    if (!isAddress(value)) {
      setStatus({ kind: "error", message: "That is not a wallet address." })
      return
    }
    router.push(`${pathname}?address=${value.toLowerCase()}`)
  }

  const flash = useCallback((text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(""), 2600)
  }, [])

  const save = async () => {
    const blob = await cardRef.current?.toBlob()
    if (!blob) return flash("The card could not be saved on this browser.")
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `hyperliquid-wrapped-${YEAR}.png`
    link.click()
    URL.revokeObjectURL(url)
    flash("Saved this side as an image.")
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      flash("Link copied.")
    } catch {
      flash("Copy the address bar to share this card.")
    }
  }

  const faces = useMemo(() => (stats ? storyFaces(stats) : blankFaces("Your year on Hyperliquid.")), [stats])
  const span = stats
    ? longDate(stats.from) === longDate(stats.to)
      ? `on ${longDate(stats.to)}`
      : `from ${longDate(stats.from)} to ${longDate(stats.to)}`
    : ""
  const onCard = Boolean(stats) && scene === LAST_SCENE
  const word = stats ? (faces[scene] as { word?: string }).word ?? "" : String(YEAR)

  // Before a wallet is read the plate waits beside the form; after, it takes the middle.
  const cardWidth = Math.round(Math.min(room.wide ? 330 : 250, (room.h - (room.wide ? 250 : 330)) / 1.5))
  const pose = useMemo<Pose>(() => {
    if (!stats) {
      return room.wide
        ? { rx: 7, ry: -16, rz: -5, scale: 1, x: room.w * 0.2, y: 0 }
        : { rx: 7, ry: -12, rz: -4, scale: 0.92, x: 0, y: room.h * 0.17 }
    }
    const hold = HOLDS[scene]
    const scale = room.wide ? hold.scale : 1 + (hold.scale - 1) * 0.55
    return { ...hold, scale, x: 0, y: room.wide ? 0 : -room.h * 0.02 }
  }, [stats, scene, room])

  const quiet =
    "rounded-[10px] border border-[#EAFBF7]/20 px-4 py-2.5 text-[15px] text-[#EAFBF7] transition-colors hover:border-[#97FCE4] hover:text-[#97FCE4] focus-visible:border-[#97FCE4] focus-visible:outline-none disabled:opacity-30 disabled:hover:border-[#EAFBF7]/20 disabled:hover:text-[#EAFBF7]"
  const solid =
    "rounded-[10px] bg-[#97FCE4] px-4 py-2.5 text-[15px] text-[#03211C] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"

  return (
    <main
      ref={rootRef}
      className="hlw-root relative h-[100svh] min-h-[560px] overflow-hidden bg-black text-[#EAFBF7]"
      style={{ fontFamily: fonts.sans, fontWeight: 500 }}
    >
      <h1 className="sr-only">Hyperliquid Wrapped {YEAR}</h1>

      {/* one word, very large and very quiet, that the clear plate stands in front of */}
      <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <span
          key={word}
          className="hlw-word whitespace-nowrap font-light leading-none tracking-[-0.06em] text-[#EAFBF7]"
          style={{ fontSize: `min(${Math.round(150 / Math.max(4, word.length))}vw, 62svh)` }}
        >
          {word}
        </span>
      </div>

      {/* the plate, and the one light behind it */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative" style={{ width: cardWidth }}>
          <div
            aria-hidden
            className="hlw-light pointer-events-none absolute left-1/2 top-1/2"
            style={{
              width: cardWidth * 3.4,
              height: cardWidth * 3.4,
              marginLeft: -cardWidth * 1.7 + pose.x,
              marginTop: -cardWidth * 1.7 + pose.y,
              transition: "margin 1.4s cubic-bezier(0.22, 1, 0.36, 1)",
              background:
                "radial-gradient(closest-side, rgba(151,252,228,0.34) 0%, rgba(80,210,193,0.16) 30%, rgba(22,96,86,0.07) 58%, rgba(3,33,28,0) 100%)",
            }}
          />
          <MetalCard
            ref={cardRef}
            faces={faces}
            look={stats ? finishFor(stats.volume) : FINISHES[0]}
            fonts={fonts}
            maxWidth={cardWidth}
            index={stats ? scene : 0}
            pose={pose}
            interactive={!stats || onCard}
            mintKey={loading ? `read-${status.count}` : stats ? "ready" : "wait"}
          />
        </div>
      </div>

      <div className="pointer-events-none absolute left-[6vw] top-[5svh] flex items-center gap-3 text-[17px]">
        <svg width={34} height={24} viewBox="22 46 156 110" aria-hidden>
          <path d={MARK} fill="#97FCE4" />
        </svg>
        Wrapped {YEAR}
      </div>

      {!stats && (
        <div className={`absolute ${room.wide ? "left-[6vw] top-1/2 w-[42vw] -translate-y-1/2" : "left-[6vw] right-[6vw] top-[13svh]"}`}>
          {loading ? (
            <p className="text-[19px] sm:text-[23px]" style={{ fontFeatureSettings: "'tnum'" }}>
              Reading {status.count.toLocaleString("en-US")} fills.
            </p>
          ) : (
            <>
              <p className="hlw-rise font-light leading-[1.02] tracking-[-0.04em] text-white" style={{ fontSize: room.wide ? "clamp(52px, 5.6vw, 92px)" : "clamp(38px, 10.5vw, 60px)" }}>
                Your {YEAR} on Hyperliquid.
              </p>
              <form onSubmit={submit} className="hlw-rise mt-7 flex max-w-[460px] items-center gap-2" style={{ animationDelay: "120ms" }}>
                <label htmlFor="wallet" className="sr-only">
                  Wallet address
                </label>
                <input
                  id="wallet"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="0x wallet address"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  className="h-12 min-w-0 flex-1 rounded-[10px] border border-[#EAFBF7]/25 bg-black px-4 text-[15px] text-[#EAFBF7] placeholder:text-[#EAFBF7]/40 focus:border-[#97FCE4] focus:outline-none"
                />
                <button type="submit" className={`h-12 shrink-0 ${solid}`}>
                  Show my year
                </button>
              </form>
              <p role="status" className="mt-3 min-h-6 text-[15px] text-[#97FCE4]">
                {status.kind === "error" ? status.message : ""}
              </p>
            </>
          )}
        </div>
      )}

      <div className="absolute inset-x-[6vw] bottom-[3.5svh] flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        {stats ? (
          <>
            <nav aria-label="Scenes" className="flex items-center gap-3">
              <button type="button" onClick={() => go(-1)} disabled={scene === 0} className={quiet}>
                Back
              </button>
              <button type="button" onClick={() => go(1)} disabled={scene === LAST_SCENE} className={quiet}>
                Next
              </button>
              <div className="ml-2 flex items-center gap-1.5">
                {faces.map((face, i) => (
                  <button key={face.id} type="button" onClick={() => setScene(i)} aria-label={`Scene ${i + 1} of ${faces.length}`} aria-current={i === scene} className="group flex h-8 items-center outline-none">
                    <span className={`block w-[3px] rounded-full transition-all duration-300 group-focus-visible:bg-white ${i === scene ? "h-5 bg-[#97FCE4]" : "h-2.5 bg-[#EAFBF7]/35 group-hover:bg-[#EAFBF7]/70"}`} />
                  </button>
                ))}
              </div>
            </nav>
            {onCard ? (
              <div className="hlw-rise flex flex-wrap items-center gap-2.5">
                <span role="status" className="mr-1 text-[15px] text-[#97FCE4]">
                  {note}
                </span>
                <button type="button" onClick={save} className={solid}>
                  Save this side
                </button>
                <button type="button" onClick={copyLink} className={quiet}>
                  Copy link
                </button>
                <a href={pathname} className={quiet}>
                  Another wallet
                </a>
              </div>
            ) : (
              stats.truncated && <p className="text-[13px] text-[#EAFBF7]/60">Only your fills {span} are counted.</p>
            )}
          </>
        ) : (
          <p className="text-[13px] text-[#EAFBF7]/55">
            Not an official Hyperliquid product.{" "}
            <a href="/2025" className="underline underline-offset-4 hover:text-[#97FCE4]">
              Last year
            </a>
          </p>
        )}
      </div>
    </main>
  )
}
