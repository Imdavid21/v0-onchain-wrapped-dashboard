"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  type Currency,
  type Money,
  type WrappedStats,
  FINISHES,
  WrappedError,
  YEAR,
  fetchRupeeRate,
  finishFor,
  isAddress,
  loadWrapped,
} from "@/lib/hyperliquid/wrapped"
import { type FaceFonts, buildFaces, coverFace } from "./faces"
import { MetalCard, type MetalCardHandle } from "./metal-card"

type Status =
  | { kind: "idle" }
  | { kind: "loading"; address: string; count: number }
  | { kind: "ready"; stats: WrappedStats }
  | { kind: "error"; message: string }

const longDate = (time: number) =>
  new Date(time).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })

export function HlWrapped({ fonts }: { fonts: FaceFonts }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const queryAddress = params.get("address") ?? ""

  const [input, setInput] = useState(queryAddress)
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [currency, setCurrency] = useState<Currency>("INR")
  const [rate, setRate] = useState<number | null>(null)
  const [note, setNote] = useState("")
  const cardRef = useRef<MetalCardHandle>(null)

  // Rupees by default, dollars on the switch. The choice is remembered.
  useEffect(() => {
    if (window.localStorage.getItem("cur") === "USD") setCurrency("USD")
    const controller = new AbortController()
    fetchRupeeRate(controller.signal).then(setRate)
    return () => controller.abort()
  }, [])

  const pickCurrency = (next: Currency) => {
    setCurrency(next)
    window.localStorage.setItem("cur", next)
  }

  // The address in the link is the source of truth, so a card can be shared.
  useEffect(() => {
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
    loadWrapped(
      queryAddress,
      (count) => setStatus({ kind: "loading", address: queryAddress, count }),
      controller.signal,
    )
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = input.trim()
    if (!isAddress(value)) {
      setStatus({ kind: "error", message: "That is not a wallet address." })
      return
    }
    router.push(`${pathname}?address=${value.toLowerCase()}`)
  }

  const stats = status.kind === "ready" ? status.stats : null
  const usingRupees = currency === "INR" && rate !== null
  const money: Money = useMemo(
    () => (usingRupees ? { currency: "INR", rate: rate as number } : { currency: "USD", rate: 1 }),
    [usingRupees, rate],
  )

  const loadingAddress = status.kind === "loading" ? status.address : ""
  const loadingCount = status.kind === "loading" ? status.count : 0
  const faces = useMemo(() => {
    if (stats) return buildFaces(stats, money)
    if (loadingAddress) {
      const line = loadingCount ? `Reading ${loadingCount.toLocaleString("en-US")} fills.` : "Reading your fills."
      return [coverFace({ address: loadingAddress, line })]
    }
    return [coverFace({ line: "Paste a wallet to engrave your year." })]
  }, [stats, money, loadingAddress, loadingCount])

  const finish = stats ? finishFor(stats.volume) : FINISHES[0]
  const span = stats
    ? longDate(stats.from) === longDate(stats.to)
      ? `on ${longDate(stats.to)}`
      : `from ${longDate(stats.from)} to ${longDate(stats.to)}`
    : ""

  const flash = useCallback((text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(""), 2400)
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
    flash("Saved this face as an image.")
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      flash("Link copied.")
    } catch {
      flash("Copy the address bar to share this card.")
    }
  }

  const quiet = "text-[#EAFBF7]/60"
  const action =
    "rounded-full border border-[#EAFBF7]/20 px-5 py-2.5 text-[15px] text-[#EAFBF7] transition-colors hover:border-[#97FCE4] hover:text-[#97FCE4] focus-visible:border-[#97FCE4] focus-visible:outline-none"

  return (
    <main
      className="hlw-root flex min-h-screen flex-col items-center overflow-x-clip bg-black px-5 pb-10 pt-12 text-[#EAFBF7] sm:pt-16"
      style={{ fontFamily: fonts.sans, fontWeight: 500 }}
    >
      <header className="flex w-full max-w-xl flex-col items-center text-center">
        <h1 className="text-[40px] leading-[1.05] sm:text-[56px]" style={{ fontFamily: fonts.serif, fontWeight: 400 }}>
          Your {YEAR} on Hyperliquid
        </h1>
        <p className={`mt-4 max-w-md text-[17px] leading-relaxed ${quiet}`}>
          One metal card, cut from your public fills. Turn it to read your year.
        </p>

        <form onSubmit={submit} className="mt-8 flex w-full max-w-md items-center gap-2">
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
            className="h-12 min-w-0 flex-1 rounded-full border border-[#EAFBF7]/20 bg-transparent px-5 text-[15px] text-[#EAFBF7] placeholder:text-[#EAFBF7]/40 focus:border-[#97FCE4] focus:outline-none"
          />
          <button
            type="submit"
            disabled={status.kind === "loading"}
            className="h-12 shrink-0 rounded-full bg-[#97FCE4] px-6 text-[15px] text-[#03211C] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAFBF7] focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-50"
          >
            {status.kind === "loading" ? "Reading" : "Engrave"}
          </button>
        </form>
        <p role="status" className="mt-3 min-h-6 text-[15px] text-[#97FCE4]">
          {status.kind === "error" ? status.message : ""}
        </p>
      </header>

      <section className="mt-6 flex w-full max-w-xl flex-col items-center" aria-label="Wrapped card">
        <MetalCard ref={cardRef} faces={faces} look={finish} fonts={fonts} mintKey={stats?.address ?? "blank"} />

        <p className={`mt-4 text-center text-[15px] ${quiet}`}>
          {stats ? "Drag to turn the card. Tap for the next face." : "Move across the card to catch the light."}
        </p>

        {stats && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button type="button" onClick={save} className={action}>
              Save this face
            </button>
            <button type="button" onClick={copyLink} className={action}>
              Copy link
            </button>
            <div role="group" aria-label="Currency" className="flex rounded-full border border-[#EAFBF7]/20 p-1">
              {(["INR", "USD"] as const).map((cur) => {
                const on = (cur === "INR") === usingRupees
                const off = cur === "INR" && rate === null
                return (
                  <button
                    key={cur}
                    type="button"
                    disabled={off}
                    aria-pressed={on}
                    onClick={() => pickCurrency(cur)}
                    className={`h-8 w-10 rounded-full text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97FCE4] disabled:opacity-30 ${
                      on ? "bg-[#EAFBF7] text-black" : "text-[#EAFBF7]/70 hover:text-[#EAFBF7]"
                    }`}
                  >
                    {cur === "INR" ? "₹" : "$"}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <p role="status" className="mt-3 min-h-6 text-[15px] text-[#97FCE4]">
          {note}
        </p>
        {stats?.truncated && (
          <p className="mt-1 max-w-sm text-center text-[15px] leading-relaxed text-[#EAFBF7]">
            This wallet trades more than the API keeps. The card covers fills {span}, {YEAR} only.
          </p>
        )}
      </section>

      <footer className={`mt-auto w-full max-w-xl pt-12 text-center text-[13px] leading-relaxed ${quiet}`}>
        {stats && (
          <p>
            Figures come from the public Hyperliquid API, for fills {span}, {YEAR}.{" "}
            {stats.truncated
              ? "The API serves only the latest 10,000 fills per wallet, so earlier trades this year are not counted. "
              : ""}
            Realized profit is closed profit minus trading fees, before funding.
            {usingRupees ? ` Rupee values use ₹${(rate as number).toFixed(2)} per dollar from open.er-api.com.` : ""}
          </p>
        )}
        <p className="mt-2">
          Built by the Hyperliquid India community. This is not an official Hyperliquid product. Last year lives at{" "}
          <a href="/2025" className="underline underline-offset-4 hover:text-[#97FCE4]">
            Onchain Wrapped 2025
          </a>
          .
        </p>
      </footer>
    </main>
  )
}
