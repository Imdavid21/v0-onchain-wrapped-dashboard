"use client"

import { useEffect, useState } from "react"
import type { WrappedData } from "@/types/onchain-wrapped"
import { Trophy, Activity, TrendingUp, Flame, Calendar, Zap, Users, DollarSign, ArrowDownRight } from "lucide-react"
import { useName } from "@coinbase/onchainkit/identity"
import { base } from "viem/chains"

interface PokemonCardProps {
  data: WrappedData
  address?: string
  isLoading?: boolean
}

export function PokemonCard({ data, address, isLoading }: PokemonCardProps) {
  const [isFlipped, setIsFlipped] = useState(false)
  const [animatedScore, setAnimatedScore] = useState(0)
  const chainScore = data.summary?.chainScore || 0

  const { data: baseName, isLoading: isLoadingBaseName } = useName({
    address: address as `0x${string}`,
    chain: base,
  })

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`

  const formatCurrency = (value: number) => {
    if (value >= 1000) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
    } else if (value >= 1) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
    } else if (value >= 0.01) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })
    } else {
      return value.toLocaleString(undefined, { maximumFractionDigits: 4, minimumFractionDigits: 2 })
    }
  }

  useEffect(() => {
    if (isLoading) return

    const duration = 1500
    const steps = 60
    const increment = chainScore / steps
    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= chainScore) {
        setAnimatedScore(chainScore)
        clearInterval(timer)
      } else {
        setAnimatedScore(Math.floor(current))
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [chainScore, isLoading])

  const getSkillLevel = (score: number) => {
    if (score >= 91) return "LEGENDARY"
    if (score >= 71) return "ELITE"
    if (score >= 51) return "EXPERT"
    if (score >= 31) return "SKILLED"
    if (score >= 11) return "BEGINNER"
    return "NPC"
  }

  const getRank = (score: number) => {
    if (score >= 91) return "#1-10"
    if (score >= 71) return "#11-100"
    if (score >= 51) return "#101-500"
    if (score >= 31) return "#501-2K"
    if (score >= 11) return "#2K-10K"
    return "#10K+"
  }

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-foreground"
    if (score >= 50) return "text-foreground/90"
    return "text-foreground/70"
  }

  const skillLevel = getSkillLevel(chainScore)
  const rank = getRank(chainScore)

  const hasTopToken =
    data.tokens?.topTokensByTransactionCount?.[0]?.symbol &&
    data.tokens.topTokensByTransactionCount[0].symbol !== "N/A" &&
    !data.tokens.topTokensByTransactionCount[0].symbol.startsWith("0x")

  const hasTopProtocol =
    data.defi?.topProtocols?.[0]?.protocolName &&
    data.defi.topProtocols[0].protocolName !== "N/A" &&
    !data.defi.topProtocols[0].protocolName.startsWith("0x")

  const insights = [
    {
      label: "TRANSACTIONS",
      value: data.transactions?.totalTransactions || 0,
      icon: Activity,
    },
    ...(hasTopToken
      ? [
          {
            label: "TOP TOKEN",
            value: data.tokens?.topTokensByTransactionCount?.[0]?.symbol || "",
            suffix: ` (${data.tokens?.topTokensByTransactionCount?.[0]?.transactionCount || 0}x)`,
            icon: TrendingUp,
          },
        ]
      : []),
    {
      label: "VOLUME",
      value: Number.parseFloat(data.transactions?.totalValueTransferredUSD || "0"),
      prefix: "$",
      icon: ArrowDownRight,
    },
    {
      label: "GAS SPENT",
      value: Number.parseFloat(data.summary?.totalGasSpentUSD || "0"),
      prefix: "$",
      icon: Flame,
    },
    {
      label: "ACTIVE DAYS",
      value: `${data.summary?.totalDaysActive || 0}/365`,
      icon: Calendar,
    },
    {
      label: "MOST ACTIVE",
      value: data.summary?.mostActiveDayOfWeek || "N/A",
      description: `${data.transactions?.mostActiveDay?.transactionCount || 0} txs`,
      icon: Zap,
    },
    ...(hasTopProtocol
      ? [
          {
            label: "TOP PROTOCOL",
            value: data.defi?.topProtocols?.[0]?.protocolName || "",
            description: `${data.defi?.topProtocols?.[0]?.interactionCount || 0} uses`,
            icon: TrendingUp,
          },
        ]
      : []),
    {
      label: "BIGGEST TX",
      value: data.transactions?.largestTransaction?.valueUSD
        ? `$${formatCurrency(Number.parseFloat(data.transactions.largestTransaction.valueUSD))}`
        : "N/A",
      description: data.transactions?.largestTransaction?.type || "",
      icon: DollarSign,
    },
    {
      label: "WALLETS",
      value: data.social?.uniqueWalletsInteractedWith || 0,
      description: "unique",
      icon: Users,
    },
  ]

  if (isLoading) {
    return (
      <div
        data-pokemon-card
        className="w-full max-w-md mx-auto aspect-[2/3] bg-background border-4 border-foreground rounded-3xl p-8 relative overflow-hidden shadow-2xl animate-pulse"
      >
        <div className="h-full flex flex-col justify-between">
          <div className="space-y-4">
            <div className="h-8 w-32 bg-foreground/10 rounded" />
            <div className="h-6 w-24 bg-foreground/10 rounded" />
          </div>
          <div className="flex-1 flex items-center justify-center">
            <div className="w-48 h-48 bg-foreground/10 rounded-full" />
          </div>
          <div className="space-y-3">
            <div className="h-10 w-full bg-foreground/10 rounded" />
            <div className="h-8 w-32 bg-foreground/10 rounded mx-auto" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="w-full max-w-md mx-auto [perspective:1000px] cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className="relative w-full aspect-[2/3] transition-transform duration-700 ease-in-out [transform-style:preserve-3d]"
        style={{
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        <div
          data-pokemon-card
          className="absolute inset-0 bg-background border-4 border-foreground rounded-3xl p-8 overflow-hidden shadow-2xl [backface-visibility:hidden]"
          style={{
            backgroundColor: "rgb(241, 245, 249)",
            backgroundImage: `linear-gradient(135deg, rgb(241, 245, 249) 0%, rgba(0, 71, 187, 0.05) 100%)`,
          }}
        >
          <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-foreground opacity-30" />
          <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-foreground opacity-30" />
          <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-foreground opacity-30" />
          <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-foreground opacity-30" />

          <div className="absolute inset-0 bg-hatch opacity-[0.02] pointer-events-none" />

          <div className="h-full flex flex-col justify-between relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-5 w-auto">
                  <svg
                    viewBox="0 0 1280 323.84"
                    className="h-full w-auto fill-foreground/40"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M447.23,323.58c-25.22,0-49.54-9.22-63.87-33.54h-8.32v26.62h-57.34V0h57.34v115.2h8.32c14.72-25.22,42.24-34.94,67.07-34.94,61.95,0,103.81,49.54,103.81,119.3s-45.95,123.9-107.01,123.9v.13ZM434.82,272.26c35.33,0,60.54-28.93,60.54-70.27s-25.73-70.27-60.54-70.27-59.65,27.52-59.65,70.27,25.22,70.27,59.65,70.27ZM660.22,323.58c-44.03,0-79.87-26.62-79.87-70.27s39.42-67.97,87.17-72.96l67.46-6.91v-12.8c0-19.71-16.13-33.54-44.54-33.54s-42.75,11.9-47.74,29.82h-55.04c5.5-43.65,41.73-76.67,102.78-76.67s97.79,28.42,97.79,83.97v112c0,14.21,1.41,33.92,2.3,39.42v.9h-55.04c-.51-7.81-.51-15.1-.51-22.91h-8.32c-14.21,22.91-39.04,29.82-66.56,29.82l.13.13ZM675.84,280.45c37.63,0,59.26-28.42,59.26-57.34v-11.52l-50.56,6.02c-31.23,3.71-46.34,12.8-46.34,33.02s15.62,29.82,37.63,29.82ZM926.08,323.58c-57.86,0-99.2-28.93-105.6-74.37h56.45c6.4,20.22,27.52,28.93,49.54,28.93s40.83-9.6,40.83-26.62-17.41-21.63-41.34-25.73l-24.32-4.1c-45.95-7.81-74.37-27.14-74.37-68.35s39.42-72.96,94.08-72.96,88.58,24.83,98.18,67.97h-55.04c-6.4-17.02-23.42-23.81-42.75-23.81s-38.53,10.11-38.53,24.32,11.9,19.33,36.74,23.42l24.32,4.1c44.54,7.3,78.46,25.73,78.46,70.27s-40.45,77.18-96.9,77.18l.26-.26ZM1166.59,323.58c-70.66,0-117.5-48.26-117.5-122.11s49.54-121.22,118.02-121.22,112.9,53.25,112.9,123.52v10.11h-174.85c2.82,38.14,29.44,60.54,61.57,60.54s42.75-9.22,50.56-25.22h58.75c-11.9,43.14-54.66,74.37-109.31,74.37h-.13ZM1223.94,175.87c-4.61-30.72-28.93-48.64-57.34-48.64s-55.04,17.41-60.54,48.64h118.02-.13Z" />
                    <path d="M13.82,316.8c-9.22,0-13.82-4.61-13.82-13.82V100.99c0-9.22,4.61-13.82,13.82-13.82h201.98c9.22,0,13.82,4.61,13.82,13.82v201.98c0,9.22-4.61,13.82-13.82,13.82H13.82Z" />
                  </svg>
                </div>
                <p className="text-xs font-mono uppercase tracking-widest text-foreground/60">2025 Wrapped</p>
              </div>
              <h1 className="text-3xl font-black uppercase tracking-tight leading-tight">
                {isLoadingBaseName ? (
                  <span className="opacity-50">Loading...</span>
                ) : baseName ? (
                  <span className="lowercase">{baseName}</span>
                ) : address ? (
                  formatAddress(address)
                ) : (
                  "Onchain User"
                )}
              </h1>
            </div>

            <div className="flex-1 flex items-center justify-center py-8">
              <div className="text-center space-y-6">
                <div className="relative mx-auto">
                  <div className="w-48 h-48 border-8 border-foreground rounded-full flex items-center justify-center bg-crosshatch-light relative overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-10"
                      style={{
                        background: `radial-gradient(circle, var(--foreground) 0%, transparent 70%)`,
                      }}
                    />
                    <div className="relative z-10 text-center">
                      <div className={`text-6xl font-black ${getScoreColor(chainScore)}`}>{animatedScore}</div>
                      <p className="text-sm font-bold uppercase tracking-wider opacity-60 mt-1">Score</p>
                    </div>
                  </div>
                  <div className="absolute -top-2 -right-2 w-16 h-16 bg-foreground border-4 border-background rounded-full flex items-center justify-center shadow-lg">
                    <Trophy className="w-8 h-8 text-background" strokeWidth={2.5} />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="border-2 border-foreground rounded-lg p-4 bg-background/80">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-mono uppercase tracking-widest opacity-60">Skill Level</p>
                  <p className="text-xl font-black uppercase tracking-wide">{skillLevel}</p>
                </div>
                <div className="h-2 border-2 border-foreground rounded overflow-hidden">
                  <div
                    className="h-full bg-crosshatch-dense transition-all duration-1500 ease-out"
                    style={{ width: `${animatedScore}%` }}
                  />
                </div>
              </div>

              <div className="text-center">
                <div className="inline-flex items-center gap-2 border-2 border-foreground px-6 py-2 rounded-full bg-foreground/10">
                  <p className="text-xs font-mono uppercase tracking-widest opacity-60">Rank</p>
                  <p className="text-lg font-black">{rank}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-20 pointer-events-none">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em]">Onchain Wrapped</p>
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-32 opacity-30 pointer-events-none">
            <p className="text-xs font-mono uppercase tracking-wider">Tap to flip</p>
          </div>
        </div>

        <div
          className="absolute inset-0 bg-background border-4 border-foreground rounded-3xl p-8 overflow-hidden shadow-2xl [backface-visibility:hidden]"
          style={{
            transform: "rotateY(180deg)",
            backgroundColor: "rgb(241, 245, 249)",
            backgroundImage: `linear-gradient(135deg, rgb(241, 245, 249) 0%, rgba(0, 71, 187, 0.05) 100%)`,
          }}
        >
          <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-foreground opacity-30" />
          <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-foreground opacity-30" />
          <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-foreground opacity-30" />
          <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-foreground opacity-30" />

          <div className="absolute inset-0 bg-hatch opacity-[0.02] pointer-events-none" />

          <div className="h-full flex flex-col relative z-10">
            <div className="space-y-2 mb-6">
              <h2 className="text-2xl font-black uppercase tracking-tight">Onchain Insights</h2>
              <p className="text-xs font-mono uppercase tracking-wider opacity-60">2025 Activity Breakdown</p>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto scrollbar-thin">
              {insights.map((insight) => (
                <div
                  key={insight.label}
                  className="border-2 border-foreground rounded-lg p-3 bg-background/80 hover:bg-hatch/20 transition-all"
                >
                  <div className="flex items-start gap-2 mb-2">
                    <insight.icon className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider leading-tight">
                      {insight.label}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-lg font-black block">
                      {insight.prefix}
                      {typeof insight.value === "string"
                        ? insight.value
                        : insight.prefix === "$"
                          ? formatCurrency(insight.value)
                          : insight.value.toLocaleString()}
                      {insight.suffix}
                    </span>
                    {insight.description && <p className="text-[10px] font-mono opacity-50">{insight.description}</p>}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-center">
              <p className="text-xs font-mono uppercase tracking-wider opacity-30">Tap to flip back</p>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-20 pointer-events-none">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em]">Onchain Wrapped</p>
          </div>
        </div>
      </div>
    </div>
  )
}
