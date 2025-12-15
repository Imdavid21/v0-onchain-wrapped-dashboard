"use client"

import { useAccount } from "wagmi"
import { useWrappedData } from "@/lib/hooks/use-wrapped-data"
import { SummaryCard } from "@/components/dashboard/summary-card"
import { TimelineCard } from "@/components/dashboard/timeline-card"
import { FooterCard } from "@/components/dashboard/footer-card"
import { Button } from "@/components/ui/button"
import { useEffect } from "react"
import { saveToLeaderboard } from "@/lib/utils/leaderboard"
import { useName } from "@coinbase/onchainkit/identity"
import { base } from "viem/chains"
import { PokemonCard } from "@/components/dashboard/pokemon-card"
// import { InsightsSection } from "@/components/dashboard/insights-section"

interface WrappedDashboardProps {
  manualAddress?: string
}

export function WrappedDashboard({ manualAddress }: WrappedDashboardProps) {
  const { address: connectedAddress } = useAccount()

  const address = manualAddress || connectedAddress

  const { data: wrappedData, isLoading, error, refetch } = useWrappedData(address)

  const { data: basename } = useName({
    address: address as `0x${string}`,
    chain: base,
  })

  useEffect(() => {
    console.log("[v0] useEffect triggered:", {
      hasWrappedData: !!wrappedData,
      hasAddress: !!address,
      chainScore: wrappedData?.summary?.chainScore,
      basename,
    })

    if (wrappedData && address && wrappedData.summary?.chainScore !== undefined) {
      const getSkillLevel = (score: number) => {
        if (score >= 91) return "LEGENDARY"
        if (score >= 71) return "ELITE"
        if (score >= 51) return "EXPERT"
        if (score >= 31) return "SKILLED"
        if (score >= 11) return "BEGINNER"
        return "NPC"
      }

      const skillLevel = getSkillLevel(wrappedData.summary.chainScore)

      console.log("[v0] Attempting to save to leaderboard...")

      saveToLeaderboard(
        address,
        wrappedData.summary.chainScore,
        skillLevel,
        wrappedData.transactions?.totalTransactions || 0,
        Number.parseFloat(wrappedData.transactions?.totalValueTransferredUSD || "0"),
        wrappedData.summary?.totalDaysActive || 0,
        basename || undefined,
      ).catch((error) => {
        console.error("[v0] Failed to save to leaderboard:", error)
      })
    }
  }, [wrappedData, address, basename])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-6 animate-blueprint-fade">
          <div className="relative w-32 h-32 mx-auto">
            {/* Animated transaction nodes */}
            <div className="absolute inset-0">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-3 h-3 bg-foreground rounded-full animate-pulse"
                  style={{
                    top: `${50 + 40 * Math.sin((i * Math.PI) / 4)}%`,
                    left: `${50 + 40 * Math.cos((i * Math.PI) / 4)}%`,
                    animationDelay: `${i * 0.1}s`,
                    opacity: 0.4,
                  }}
                />
              ))}
            </div>
            {/* Scanning line effect */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute w-full h-0.5 bg-foreground/40 animate-scan" />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-2xl font-bold uppercase tracking-wider">Analyzing</p>
            <p className="text-sm font-mono uppercase tracking-wider opacity-60">Reading blockchain data...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !wrappedData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="blueprint-card p-10 text-center space-y-6 max-w-md animate-blueprint-fade">
          <div className="w-20 h-20 mx-auto border-4 border-foreground flex items-center justify-center bg-crosshatch opacity-20">
            <span className="text-4xl font-bold">!</span>
          </div>
          <div className="space-y-3">
            <p className="text-2xl font-bold uppercase tracking-wide">DATA UNAVAILABLE</p>
            <p className="text-sm font-mono uppercase tracking-wider opacity-70">
              {error?.message || "FAILED TO FETCH WRAPPED DATA"}
            </p>
          </div>
          <Button
            onClick={() => refetch()}
            className="mt-6 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider"
          >
            RETRY CONNECTION
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        {/* Pokemon-style card */}
        <div className="max-w-md mx-auto">
          <PokemonCard key={address} data={wrappedData} address={address} isLoading={isLoading} />
        </div>

        {/* Insights section */}
        {/* <InsightsSection data={wrappedData} /> */}

        {/* Existing cards */}
        <SummaryCard data={wrappedData} />
        <TimelineCard data={wrappedData} />
        <FooterCard address={address} data={wrappedData} />
      </div>
    </div>
  )
}
