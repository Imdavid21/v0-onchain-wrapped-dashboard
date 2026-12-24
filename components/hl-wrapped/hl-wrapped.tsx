"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { type WrappedStats, WrappedError, YEAR, formatMoney, isAddress, loadWrapped, traderType } from "@/lib/hyperliquid/wrapped"
import { Aurora } from "./aurora"
import type { FaceFonts } from "./faces"
import { Mark, Scene, addressChip, scenesFor } from "./story"
import { summaryImage } from "./summary-image"

type Status =
  | { kind: "idle" }
  | { kind: "loading"; address: string; count: number }
  | { kind: "ready"; stats: WrappedStats }
  | { kind: "error"; message: string }

// The card is designed once at this size and scaled to fit the screen.
const CARD_W = 500
const CARD_H = 664

const longDate = (time: number) =>
  new Date(time).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })

export function HlWrapped({ fonts }: { fonts: FaceFonts }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const queryAddress = params.get("address") ?? ""

  const [input, setInput] = useState(queryAddress)
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [index, setIndex] = useState(0)
  const [note, setNote] = useState("")
  const [fit, setFit] = useState({ scale: 1, wide: false })
  const stageRef = useRef<HTMLDivElement>(null)

  // The address in the link is the source of truth, so a card can be shared.
  useEffect(() => {
    setIndex(0)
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

  // Scale the card to the room it has.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const scale = Math.min(1.12, (stage.clientWidth - 24) / CARD_W, (stage.clientHeight - 56) / CARD_H)
      setFit({ scale: Math.max(0.5, scale), wide: stage.clientWidth >= 1080 })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  const stats = status.kind === "ready" ? status.stats : null
  const scenes = useMemo(() => (stats ? scenesFor(stats) : []), [stats])
  const type = useMemo(() => (stats ? traderType(stats) : null), [stats])
  const scene = scenes[index]
  const last = scenes.length - 1

  const go = useCallback((delta: number) => setIndex((i) => Math.max(0, Math.min(scenes.length - 1, i + delta))), [scenes.length])

  useEffect(() => {
    if (!stats) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.closest("input, [role=button]")) return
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

  const span = stats
    ? longDate(stats.from) === longDate(stats.to)
      ? `on ${longDate(stats.to)}`
      : `from ${longDate(stats.from)} to ${longDate(stats.to)}`
    : ""

  const flash = useCallback((text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(""), 2600)
  }, [])

  const actions = useMemo(
    () => ({
      note,
      onShare() {
        if (!stats || !type) return
        const text = `My ${YEAR} on Hyperliquid: ${formatMoney(stats.volume)} traded across ${stats.trades.toLocaleString("en-US")} trades. I am ${type.name}.`
        const url = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`
        window.open(url, "_blank", "noopener,noreferrer")
      },
      async onSave(hidden: boolean) {
        if (!stats || !type) return
        const blob = await summaryImage(stats, type, fonts.sans, hidden)
        if (!blob) return flash("The card could not be saved on this browser.")
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `hyperliquid-wrapped-${YEAR}.png`
        link.click()
        URL.revokeObjectURL(url)
        flash("Saved your card as an image.")
      },
      async onCopy() {
        try {
          await navigator.clipboard.writeText(window.location.href)
          flash("Link copied.")
        } catch {
          flash("Copy the address bar to share this card.")
        }
      },
    }),
    [stats, type, fonts.sans, note, flash],
  )

  const loading = status.kind === "loading"
  const side = scene && fit.wide ? scene.side : "center"
  const shift = side === "left" ? -270 : side === "right" ? 270 : 0
  const arrow =
    "flex h-10 w-10 items-center justify-center rounded-full border border-[#EAFBF7]/20 text-[#EAFBF7] transition-colors hover:border-[#97FCE4] hover:text-[#97FCE4] focus-visible:border-[#97FCE4] focus-visible:outline-none disabled:opacity-25 disabled:hover:border-[#EAFBF7]/20 disabled:hover:text-[#EAFBF7]"

  return (
    <main
      className="hlw-root relative flex h-[100svh] min-h-[560px] flex-col items-center overflow-hidden bg-black text-[#EAFBF7]"
      style={{ fontFamily: fonts.sans }}
    >
      <Aurora />
      <h1 className="sr-only">Hyperliquid Wrapped {YEAR}</h1>

      <div ref={stageRef} className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        {scene && side !== "center" && (
          <div
            key={scene.id}
            aria-hidden
            className="absolute top-1/2 w-[420px] -translate-y-1/2"
            style={{ left: `calc(50% + ${side === "left" ? 70 : -490}px)` }}
          >
            <p className="hlw-in text-[13px] uppercase tracking-[0.3em] text-[#EAFBF7]/80" style={{ ["--i" as string]: 3 }}>
              {scene.label}
            </p>
            <p className="hlw-in mt-5 text-[50px] font-normal leading-[1.1] tracking-[-0.025em] text-white" style={{ ["--i" as string]: 5 }}>
              {scene.caption[0]}
              <br />
              <span className="hlw-lit">{scene.caption[1]}</span>
            </p>
          </div>
        )}

        <div
          className="transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(${shift}px)`, width: CARD_W * fit.scale, height: CARD_H * fit.scale }}
        >
          <div className="hlw-frame origin-top-left" style={{ width: CARD_W, height: CARD_H, transform: `scale(${fit.scale})` }}>
            <div className="hlw-pane h-full w-full overflow-hidden">
              {stats && scene && type ? (
                <Scene key={scene.id} scene={scene} number={index + 1} stats={stats} type={type} fonts={fonts} span={span} actions={actions} />
              ) : (
                <div className="flex h-full flex-col px-8 pb-9 pt-7">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[17px] tracking-[-0.01em] text-white">Hyperliquid</span>
                    <span className="tracking-[0.08em] text-[#EAFBF7]/50">
                      {loading ? addressChip(status.address) : String(YEAR)}
                    </span>
                  </div>
                  <div className="hlw-float flex flex-1 items-center justify-center">
                    <Mark size={300} glow />
                  </div>
                  <div className="flex flex-col items-center text-center">
                    <p className="text-[34px] tracking-[-0.025em] text-white">
                      Your {YEAR} <span className="hlw-lit">Wrapped</span>
                    </p>
                    <p className="mt-2 text-[14px] text-[#EAFBF7]/60">Every fill you made this year, counted.</p>
                    <form onSubmit={submit} className="mt-6 flex w-full items-center gap-2">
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
                        className="h-11 min-w-0 flex-1 rounded-[10px] border border-[#EAFBF7]/15 bg-black/40 px-4 text-[14px] text-[#EAFBF7] placeholder:text-[#EAFBF7]/35 focus:border-[#97FCE4] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="h-11 shrink-0 rounded-[10px] bg-[#EAFBF7] px-5 text-[14px] font-medium text-black transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97FCE4] disabled:opacity-70"
                      >
                        {loading
                          ? status.count
                            ? `Reading ${status.count.toLocaleString("en-US")} fills`
                            : "Reading fills"
                          : "Let's go →"}
                      </button>
                    </form>
                    <p role="status" className="mt-3 min-h-5 text-[13px] text-[#97FCE4]">
                      {status.kind === "error" ? status.message : ""}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex h-[72px] w-full shrink-0 flex-col items-center justify-center gap-2 px-4">
        {stats ? (
          <nav aria-label="Scenes" className="flex items-center gap-2.5 sm:gap-4">
            <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous scene" className={arrow}>
              ←
            </button>
            <div className="flex items-center gap-1.5">
              {scenes.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`${s.label}, scene ${i + 1} of ${scenes.length}`}
                  aria-current={i === index}
                  className="group flex h-8 items-center outline-none"
                >
                  <span
                    className={`block h-[3px] rounded-full transition-all duration-300 group-focus-visible:bg-white ${
                      i === index ? "w-7 bg-[#97FCE4]" : "w-3 bg-[#EAFBF7]/30 group-hover:bg-[#EAFBF7]/60"
                    }`}
                  />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => go(1)} disabled={index === last} aria-label="Next scene" className={arrow}>
              →
            </button>
            <a href={pathname} className="ml-1 whitespace-nowrap text-[13px] text-[#EAFBF7]/70 underline-offset-4 hover:text-[#97FCE4] hover:underline">
              Another wallet
            </a>
          </nav>
        ) : (
          <p className="max-w-xl text-center text-[12px] leading-relaxed text-[#EAFBF7]/55">
            A community project, not an official Hyperliquid product. Figures come from the public Hyperliquid API. Last
            year lives at{" "}
            <a href="/2025" className="underline underline-offset-4 hover:text-[#97FCE4]">
              Onchain Wrapped 2025
            </a>
            .
          </p>
        )}
        {stats?.truncated && (
          <p className="text-center text-[12px] text-[#EAFBF7]/70">
            This wallet trades more than the API keeps. The story covers fills {span}, {YEAR} only.
          </p>
        )}
      </div>
    </main>
  )
}
