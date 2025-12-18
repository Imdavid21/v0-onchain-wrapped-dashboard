"use client"

import { useWrappedData } from "@/lib/hooks/use-wrapped-data"
import { SummaryCard } from "@/components/dashboard/summary-card"
import { TimelineCard } from "@/components/dashboard/timeline-card"
import { FooterCard } from "@/components/dashboard/footer-card"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { PokemonCard } from "@/components/dashboard/pokemon-card"

interface WrappedDashboardProps {
  manualAddress?: string
  forceRefresh?: boolean
}

export function WrappedDashboard({ manualAddress, forceRefresh = false }: WrappedDashboardProps) {
  const address = manualAddress

  const [loadingStartTime, setLoadingStartTime] = useState<number | null>(null)
  const [progressPercent, setProgressPercent] = useState(0)
  const [currentStep, setCurrentStep] = useState("Initializing...")
  const [currentChain, setCurrentChain] = useState<string>("")

  const { data: wrappedData, isLoading, error, refetch } = useWrappedData(address, forceRefresh)

  useEffect(() => {
    console.log("[v0] [Dashboard] State update:", {
      hasData: !!wrappedData,
      isLoading,
      hasError: !!error,
      address,
      dataScore: wrappedData?.summary?.chainScore,
      dataTx: wrappedData?.transactions?.totalTransactions,
    })
  }, [wrappedData, isLoading, error, address])

  useEffect(() => {
    if (isLoading && !loadingStartTime) {
      setLoadingStartTime(Date.now())
      setProgressPercent(0)
      setCurrentStep("Initializing multi-chain fetch...")
      setCurrentChain("")
    }
  }, [isLoading, loadingStartTime])

  useEffect(() => {
    if (!isLoading || !loadingStartTime) return

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - loadingStartTime) / 1000)

      let estimatedProgress = 0
      let stepMessage = ""
      let chainName = ""

      if (elapsed < 40) {
        const chainIndex = Math.floor(elapsed / 8)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = (elapsed / 40) * 33
        stepMessage = "Fetching transactions"
      } else if (elapsed < 65) {
        const chainIndex = Math.floor((elapsed - 40) / 5)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = 33 + ((elapsed - 40) / 25) * 22
        stepMessage = "Fetching token balances"
      } else if (elapsed < 105) {
        const chainIndex = Math.floor((elapsed - 65) / 8)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = 55 + ((elapsed - 65) / 40) * 33
        stepMessage = "Fetching token transfers"
      } else {
        estimatedProgress = 88 + Math.min(12, (elapsed - 105) * 0.5)
        stepMessage = "Computing multi-chain analytics"
        chainName = ""
      }

      setProgressPercent(Math.min(99, estimatedProgress))
      setCurrentStep(stepMessage)
      setCurrentChain(chainName)
    }, 500)

    return () => clearInterval(interval)
  }, [isLoading, loadingStartTime])

  useEffect(() => {
    if (wrappedData && !isLoading) {
      setProgressPercent(100)
      setCurrentStep("Complete!")
      setCurrentChain("")

      console.log("[v0] [Dashboard] Data loaded successfully:", {
        address: address,
        score: wrappedData?.summary?.chainScore,
        transactions: wrappedData?.transactions?.totalTransactions,
        hasChainBreakdown: !!wrappedData?.summary?.chainBreakdown,
        chainCount: wrappedData?.summary?.chainBreakdown ? Object.keys(wrappedData.summary.chainBreakdown).length : 0,
      })
    }
  }, [wrappedData, isLoading, address])

  const showCards = true

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/20">
        <div className="text-center space-y-8 max-w-md">
          <div className="relative inline-flex mx-auto">
            <div className="w-48 h-64 border-4 border-foreground/20 rounded-3xl relative overflow-hidden bg-background/50 backdrop-blur">
              <div
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-primary/20 via-primary/10 to-transparent transition-all duration-300 ease-out"
                style={{ height: `${progressPercent}%` }}
              />

              <div
                className="absolute inset-0 opacity-[0.15]"
                style={{
                  backgroundImage: `
                  repeating-linear-gradient(0deg, transparent, transparent 3px, currentColor 3px, currentColor 4px),
                  repeating-linear-gradient(90deg, transparent, transparent 3px, currentColor 3px, currentColor 4px)
                `,
                  backgroundSize: "8px 8px",
                }}
              />

              <div className="absolute inset-4 flex flex-col justify-end gap-0.5 overflow-hidden">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 bg-foreground/10 animate-pulse"
                    style={{
                      width: `${30 + Math.random() * 70}%`,
                      animationDelay: `${i * 100}ms`,
                      animationDuration: "1.5s",
                    }}
                  />
                ))}
              </div>

              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="relative">
                  <div className="flex items-center justify-center">
                    <span className="text-xl font-bold font-mono tabular-nums">{Math.floor(progressPercent)}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-black uppercase tracking-tight font-mono">{currentStep}</h2>
            {currentChain && (
              <p className="text-base font-bold text-primary font-mono flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                {currentChain}
              </p>
            )}

            <div className="w-full max-w-xs mx-auto">
              <div className="h-3 border-2 border-foreground/30 overflow-hidden bg-background relative">
                <div
                  className="h-full bg-primary transition-all duration-300 ease-out relative"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundImage:
                      "repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(255,255,255,0.1) 4px, rgba(255,255,255,0.1) 8px)",
                  }}
                />
              </div>
            </div>

            <p className="text-xs font-mono text-muted-foreground/70 mt-4 px-4 leading-relaxed">
              Data may be inaccurate due to reliance on multiple APIs, but the card looks based AF.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // This prevents showing error state when data actually exists
  if (!isLoading && !wrappedData && error) {
    const errorMessage = error?.message || "Failed to fetch data"
    const isNetworkError = errorMessage.includes("fetch") || errorMessage.includes("network")
    const isServerError = errorMessage.includes("500") || errorMessage.includes("initialization")

    return (
      <div className="min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-md mx-auto">
            <PokemonCard key={address} data={null} address={address} />
          </div>

          {/* Error message */}
          <div className="flex items-center justify-center p-4">
            <div className="blueprint-card p-10 text-center space-y-6 max-w-md animate-blueprint-fade">
              <div className="w-20 h-20 mx-auto border-4 border-foreground flex items-center justify-center bg-crosshatch opacity-20">
                <span className="text-4xl font-bold">!</span>
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold uppercase tracking-wide">DATA UNAVAILABLE</p>
                <p className="text-sm font-mono uppercase tracking-wider opacity-70">{errorMessage}</p>
                {isServerError && (
                  <p className="text-xs font-mono text-muted-foreground mt-2">
                    Server configuration issue. Check environment variables.
                  </p>
                )}
                {isNetworkError && (
                  <p className="text-xs font-mono text-muted-foreground mt-2">Network error. Check your connection.</p>
                )}
              </div>
              <Button
                onClick={() => refetch()}
                className="mt-6 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider"
              >
                RETRY CONNECTION
              </Button>
            </div>
          </div>

          <FooterCard address={address} data={null} />
        </div>
      </div>
    )
  }

  if (!wrappedData) {
    console.error("[v0] [Dashboard] ERROR: No data, not loading, no error - invalid state!")
    return (
      <div className="min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-md mx-auto">
            <PokemonCard key={address} data={null} address={address} />
          </div>
          <div className="flex items-center justify-center p-4">
            <div className="blueprint-card p-10 text-center space-y-6 max-w-md animate-blueprint-fade">
              <div className="w-20 h-20 mx-auto border-4 border-foreground flex items-center justify-center bg-crosshatch opacity-20">
                <span className="text-4xl font-bold">!</span>
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold uppercase tracking-wide">PLEASE ENTER ADDRESS</p>
                <p className="text-sm font-mono uppercase tracking-wider opacity-70">Enter a wallet address to begin</p>
              </div>
            </div>
          </div>
          <FooterCard address={address} data={null} />
        </div>
      </div>
    )
  }

  console.log("[v0] [Dashboard] Rendering with data")
  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="max-w-md mx-auto">
          <PokemonCard key={address} data={wrappedData} address={address} />
        </div>

        <SummaryCard data={wrappedData} />
        <TimelineCard data={wrappedData} />
        <FooterCard address={address} data={wrappedData} />
      </div>
    </div>
  )
}
