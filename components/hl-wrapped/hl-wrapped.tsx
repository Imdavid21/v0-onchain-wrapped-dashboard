"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { type WrappedStats, WrappedError, YEAR, finishFor, formatMoney, isAddress, loadWrapped } from "@/lib/hyperliquid/wrapped"
import { type FaceFonts, buildFaces } from "./faces"
import { Mark } from "./market-card"
import { MetalCard, type MetalCardHandle } from "./metal-card"
import { LAST_SCENE, Ribbon } from "./ribbon"

type Status =
  | { kind: "idle" }
  | { kind: "loading"; address: string; count: number }
  | { kind: "ready"; stats: WrappedStats }
  | { kind: "error"; message: string }

const longDate = (time: number) =>
  new Date(time).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })

// Counts a figure in. The digits are tabular, so the number never shifts sideways.
function useCount(target: number, ms = 1400): number {
  const [value, setValue] = useState(target)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setValue(target)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setValue(target * (0.5 - 0.5 * Math.cos(Math.PI * Math.pow(t, 0.8))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}

function Figure({ value, format }: { value: number; format: (v: number) => string }) {
  return <>{format(useCount(value))}</>
}

export function HlWrapped({ fonts }: { fonts: FaceFonts }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const queryAddress = params.get("address") ?? ""

  const [input, setInput] = useState(queryAddress)
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [scene, setScene] = useState(0)
  const [note, setNote] = useState("")
  const [room, setRoom] = useState({ scale: 1, wide: true })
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
    const measure = () => {
      const wide = root.clientWidth >= 900
      const scale = Math.min(root.clientWidth / (wide ? 1440 : 640), root.clientHeight / (wide ? 810 : 1050))
      setRoom({ scale: Math.max(0.42, Math.min(1.2, scale)), wide })
    }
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

  const faces = useMemo(() => (stats ? buildFaces(stats) : null), [stats])
  const span = stats
    ? longDate(stats.from) === longDate(stats.to)
      ? `on ${longDate(stats.to)}`
      : `from ${longDate(stats.from)} to ${longDate(stats.to)}`
    : ""

  // One number and one line for each scene.
  const scenes = useMemo(() => {
    if (!stats) return []
    const top = stats.markets[0]
    return [
      {
        figure: <Figure value={stats.volume} format={(v) => formatMoney(v)} />,
        line: stats.truncated ? "traded in the fills the API still keeps." : `traded on Hyperliquid in ${YEAR}.`,
      },
      {
        figure: <Figure value={stats.trades} format={(v) => Math.round(v).toLocaleString("en-US")} />,
        line: stats.trades === 1 ? "trade, settled onchain." : "trades, every one settled onchain.",
      },
      { figure: top?.name ?? "", line: stats.marketCount > 1 ? "was the market you traded most." : "was the one market you traded." },
      {
        figure: <Figure value={stats.yearPnl ?? stats.realizedPnl} format={(v) => formatMoney(v, true)} />,
        line: stats.yearPnl !== null ? `made in ${YEAR}, funding included.` : "realized after fees.",
      },
      { figure: null, line: `Your ${YEAR}, on one card.` },
    ]
  }, [stats])
  const now = scenes[scene]
  const onCard = Boolean(stats) && scene === LAST_SCENE

  const quiet =
    "rounded-[10px] border border-[#EAFBF7]/20 px-4 py-2.5 text-[15px] text-[#EAFBF7] transition-colors hover:border-[#97FCE4] hover:text-[#97FCE4] focus-visible:border-[#97FCE4] focus-visible:outline-none disabled:opacity-30 disabled:hover:border-[#EAFBF7]/20 disabled:hover:text-[#EAFBF7]"
  const figureSize = room.wide ? "clamp(84px, 10.4vw, 176px)" : "clamp(58px, 17vw, 96px)"

  return (
    <main
      ref={rootRef}
      className="hlw-root relative h-[100svh] min-h-[560px] overflow-hidden bg-black text-[#EAFBF7]"
      style={{ fontFamily: fonts.sans, fontWeight: 500 }}
    >
      <h1 className="sr-only">Hyperliquid Wrapped {YEAR}</h1>

      {/* the world: the ribbon of cards, and the one card it becomes */}
      <div
        className="absolute inset-0"
        style={{
          // the cards fall away into the dark before they reach the words
          maskImage: room.wide
            ? "linear-gradient(to right, transparent 39%, black 53%)"
            : "linear-gradient(to bottom, transparent 30%, black 40%)",
          WebkitMaskImage: room.wide
            ? "linear-gradient(to right, transparent 39%, black 53%)"
            : "linear-gradient(to bottom, transparent 30%, black 40%)",
        }}
      >
      <div className="absolute" style={room.wide ? { left: "34%", right: 0, top: 0, bottom: 0 } : { left: 0, right: 0, top: "36%", bottom: "8%" }}>
        <Ribbon markets={stats ? stats.markets : null} scene={stats ? scene : 0} hurry={loading} scale={room.scale} />
        {stats && faces && (
          <div
            className="absolute left-1/2 top-1/2 transition-opacity duration-700"
            style={{
              width: 300 * room.scale,
              transform: "translate(-50%, -50%)",
              opacity: onCard ? 1 : 0,
              transitionDelay: onCard ? "450ms" : "0ms",
              pointerEvents: onCard ? "auto" : "none",
              zIndex: 200000,
            }}
          >
            <MetalCard ref={cardRef} faces={faces} look={finishFor(stats.volume)} fonts={fonts} maxWidth={Math.round(292 * room.scale)} mintKey={onCard ? "card" : "wait"} />
          </div>
        )}
      </div>
      </div>

      <div className="pointer-events-none absolute left-[6vw] top-[5svh] flex items-center gap-3 text-[17px] text-[#EAFBF7]">
        <Mark width={34} color="#97FCE4" />
        Wrapped {YEAR}
      </div>

      {/* the words: one number, one line */}
      <div
        className={`pointer-events-none absolute ${room.wide ? "left-[6vw] top-1/2 w-[40vw] -translate-y-1/2" : "left-[6vw] right-[6vw] top-[13svh]"}`}
        style={{ zIndex: 300000 }}
      >
        {stats && now ? (
          <div key={scene} aria-live="polite">
            {now.figure !== null && (
              <p
                className="hlw-rise whitespace-nowrap font-light leading-[0.95] tracking-[-0.045em] text-white"
                style={{ fontSize: figureSize, fontFeatureSettings: "'tnum'" }}
              >
                {now.figure}
              </p>
            )}
            <p className={`hlw-rise text-[#EAFBF7] ${now.figure === null ? "text-[34px] font-light leading-tight tracking-[-0.02em] sm:text-[52px]" : "mt-4 text-[19px] sm:text-[23px]"}`} style={{ animationDelay: "120ms" }}>
              {now.line}
            </p>
            {onCard && (
              <div className="hlw-rise pointer-events-auto mt-7" style={{ animationDelay: "240ms" }}>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={save} className="rounded-[10px] bg-[#97FCE4] px-4 py-2.5 text-[15px] text-[#03211C] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    Save this side
                  </button>
                  <button type="button" onClick={copyLink} className={quiet}>
                    Copy link
                  </button>
                  <a href={pathname} className={quiet}>
                    Another wallet
                  </a>
                </div>
                <p role="status" className="mt-3 min-h-6 text-[15px] text-[#97FCE4]">
                  {note}
                </p>
              </div>
            )}
          </div>
        ) : loading ? (
          <div>
            <p className="whitespace-nowrap font-light leading-[0.95] tracking-[-0.045em] text-white" style={{ fontSize: figureSize, fontFeatureSettings: "'tnum'" }}>
              {status.count.toLocaleString("en-US")}
            </p>
            <p className="mt-4 text-[19px] text-[#EAFBF7] sm:text-[23px]">fills read from your wallet so far.</p>
          </div>
        ) : (
          <div className="pointer-events-auto">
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
              <button type="submit" className="h-12 shrink-0 rounded-[10px] bg-[#97FCE4] px-5 text-[15px] text-[#03211C] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                Show my year
              </button>
            </form>
            <p role="status" className="mt-3 min-h-6 text-[15px] text-[#97FCE4]">
              {status.kind === "error" ? status.message : ""}
            </p>
          </div>
        )}
      </div>

      {/* the way through */}
      <div className="absolute inset-x-[6vw] bottom-[3.5svh] flex items-end justify-between gap-6" style={{ zIndex: 300000 }}>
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
                {scenes.map((_, i) => (
                  <button key={i} type="button" onClick={() => setScene(i)} aria-label={`Scene ${i + 1} of ${scenes.length}`} aria-current={i === scene} className="group flex h-8 items-center outline-none">
                    <span className={`block w-[3px] rounded-full transition-all duration-300 group-focus-visible:bg-white ${i === scene ? "h-5 bg-[#97FCE4]" : "h-2.5 bg-[#EAFBF7]/35 group-hover:bg-[#EAFBF7]/70"}`} />
                  </button>
                ))}
              </div>
            </nav>
            {stats.truncated && (
              <p className="max-w-[300px] text-right text-[13px] leading-relaxed text-[#EAFBF7]/60">
                Only your fills {span} are counted.
              </p>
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
