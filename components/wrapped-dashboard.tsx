"use client"

import { useAccount } from "wagmi"
import { useWrappedData } from "@/lib/hooks/use-wrapped-data"
import { SummaryCard } from "@/components/dashboard/summary-card"
import { TimelineCard } from "@/components/dashboard/timeline-card"
import { FooterCard } from "@/components/dashboard/footer-card"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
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

    if (wrappedData && address && wrappedData?.summary?.chainScore !== undefined) {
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

  const [loadingProgress, setLoadingProgress] = useState(0)
  const [blocks, setBlocks] = useState<Array<{ id: number; active: boolean; newest: boolean }>>([])

  useEffect(() => {
    if (!isLoading) return

    // Simulate progress
    const progressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev >= 100) return 0
        return prev + Math.random() * 15
      })
    }, 300)

    // Animate blocks
    const blockInterval = setInterval(() => {
      setBlocks((prev) => {
        const newBlocks = [...prev]
        const newBlock = {
          id: Date.now(),
          active: true,
          newest: true,
        }

        // Mark previous newest as not newest
        newBlocks.forEach((block) => (block.newest = false))

        newBlocks.push(newBlock)

        // Keep only last 60 blocks
        if (newBlocks.length > 60) {
          newBlocks.shift()
        }

        return newBlocks
      })
    }, 150)

    return () => {
      clearInterval(progressInterval)
      clearInterval(blockInterval)
    }
  }, [isLoading])

  if (isLoading) {
    const fillThreshold = Math.min(Math.floor((loadingProgress / 100) * 7), 7)

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-2xl space-y-10 animate-in fade-in duration-500">
          {/* Title with staggered animation */}
          <div className="text-center space-y-3">
            <h2
              className="text-3xl font-bold text-foreground animate-in slide-in-from-bottom-4 duration-700"
              style={{ animationDelay: "100ms" }}
            >
              Building Your Card
            </h2>
            <p
              className="text-sm text-muted-foreground animate-in slide-in-from-bottom-4 duration-700"
              style={{ animationDelay: "200ms" }}
            >
              Analyzing your Base blockchain activity
            </p>
          </div>

          {/* Activity Indicator - inspired by reference */}
          <div className="animate-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "300ms" }}>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Data Collection
              </span>
              <span className="text-xs font-mono text-muted-foreground">{Math.floor(loadingProgress)}%</span>
            </div>

            <div className="flex items-center justify-center gap-4 px-6 py-4 rounded-xl bg-muted/20 border border-border/30 backdrop-blur-sm">
              <span className="text-xs font-medium text-muted-foreground">Low</span>
              <div className="flex gap-2">
                {Array.from({ length: 7 }).map((_, i) => {
                  const isFilled = i < fillThreshold
                  return (
                    <div
                      key={i}
                      className={`w-3 h-3 rounded-full transition-all duration-300 ease-out ${
                        isFilled ? "bg-blue-500 shadow-lg shadow-blue-500/50 scale-110" : "bg-blue-500/20"
                      }`}
                      style={{
                        transitionDelay: `${i * 50}ms`,
                      }}
                    />
                  )
                })}
              </div>
              <span className="text-xs font-medium text-muted-foreground">High</span>
            </div>
          </div>

          {/* Animated Block Grid - minimal Base theme */}
          <div className="animate-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "400ms" }}>
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-muted/10 to-muted/5 border border-border/20 p-6 backdrop-blur-sm">
              <div className="grid grid-cols-15 gap-2">
                {blocks.slice(-60).map((block) => (
                  <div
                    key={block.id}
                    className={`
                      aspect-square rounded-full transition-all duration-500 ease-out
                      ${block.active ? "bg-blue-500/40" : "bg-blue-500/5"}
                      ${block.newest ? "ring-2 ring-blue-400/50 scale-125 shadow-lg shadow-blue-500/30" : "scale-100"}
                    `}
                  />
                ))}
                {/* Fill remaining slots */}
                {Array.from({ length: Math.max(0, 60 - blocks.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="aspect-square rounded-full bg-blue-500/5" />
                ))}
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="animate-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "500ms" }}>
            <div className="h-1 bg-muted/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.min(loadingProgress, 100)}%` }}
              />
            </div>
          </div>

          {/* Status indicators with staggered pulse */}
          <div className="animate-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "600ms" }}>
            <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-2 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Scanning transactions
              </span>
              <span className="opacity-30">•</span>
              <span className="flex items-center gap-2 animate-pulse" style={{ animationDelay: "300ms" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Computing metrics
              </span>
              <span className="opacity-30">•</span>
              <span className="flex items-center gap-2 animate-pulse" style={{ animationDelay: "600ms" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Building card
              </span>
            </div>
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
