"use client"

import type React from "react"
import { useEffect, useState, useMemo } from "react"
import type { WrappedData } from "@/types/onchain-wrapped"
import { Activity, TrendingUp, Flame, Calendar, Zap, Users, DollarSign, ArrowDownRight } from "lucide-react"

interface PokemonCardProps {
  data: WrappedData | null
  address?: string
  isLoading?: boolean
}

export function PokemonCard({ data, address, isLoading }: PokemonCardProps) {
  const [isFlipped, setIsFlipped] = useState(false)
  const [animatedScore, setAnimatedScore] = useState(0)
  const chainScore = useMemo(() => {
    const score = data?.summary?.chainScore

    console.log("[v0] [PokemonCard] Score calculation:", {
      raw: score,
      type: typeof score,
      isNumber: typeof score === "number",
      isValid: typeof score === "number" && score >= 0,
      hasSummary: !!data?.summary,
      summaryKeys: data?.summary ? Object.keys(data.summary) : [],
      hasData: !!data,
      dataKeys: data ? Object.keys(data) : [],
    })

    if (typeof score === "number" && score >= 0) {
      console.log("[v0] [PokemonCard] Using valid score:", score)
      return score
    }

    console.warn("[v0] [PokemonCard] ⚠️ INVALID SCORE - Defaulting to 0")
    console.warn("[v0] [PokemonCard] Score value:", score, "Type:", typeof score)
    console.warn("[v0] [PokemonCard] Has summary:", !!data?.summary)
    console.warn("[v0] [PokemonCard] Data structure:", data ? Object.keys(data) : "no data")

    if (data && !data.summary) {
      console.error("[v0] [PokemonCard] CRITICAL: Data exists but missing summary object!")
      console.error("[v0] [PokemonCard] This should never happen - API should return summary")
    }

    return 0
  }, [data])

  const dominantChain = useMemo(() => {
    const chains = {
      1: { name: "Ethereum", logo: "/images/eth-diamond-purple.png", logoType: "image" as const },
      8453: { name: "Base", logo: null, logoType: "svg" as const },
      137: { name: "Polygon", logo: "/images/polygon-logo-new.png", logoType: "image" as const },
      42161: { name: "Arbitrum", logo: "/images/arbitrum-logo.png", logoType: "image" as const },
      999: { name: "HyperEVM", logo: "/images/hyperevm-logo.png", logoType: "image" as const },
    }

    if (!data) {
      console.log(`[v0] No data available, defaulting to Ethereum`)
      return { chainId: 1 as keyof typeof CHAIN_STYLES, ...chains[1] }
    }

    const chainBreakdown = data?.summary?.chainBreakdown

    if (chainBreakdown && Object.keys(chainBreakdown).length > 0) {
      let maxScore = 0
      let dominantChainId = 1

      const totalTx = Object.values(chainBreakdown).reduce((sum, c) => sum + c.transactionCount, 0)
      const totalVolume = Object.values(chainBreakdown).reduce((sum, c) => sum + Number(c.volumeUSD), 0)

      console.log(`[v0] Calculating dominant chain from ${Object.keys(chainBreakdown).length} chains`)

      for (const [chainIdStr, chainData] of Object.entries(chainBreakdown)) {
        const chainId = Number(chainIdStr)
        if (!(chainId in chains)) continue

        const txPercent = totalTx > 0 ? chainData.transactionCount / totalTx : 0
        const volumePercent = totalVolume > 0 ? Number(chainData.volumeUSD) / totalVolume : 0
        const weightedScore = txPercent * 0.4 + volumePercent * 0.6

        if (weightedScore > maxScore) {
          maxScore = weightedScore
          dominantChainId = chainId
        }
      }

      console.log(
        `[v0] Dominant chain: ${chains[dominantChainId as keyof typeof chains]?.name || "Unknown"} (chainId: ${dominantChainId}, score: ${(maxScore * 100).toFixed(1)}%)`,
      )

      return {
        chainId: dominantChainId as keyof typeof CHAIN_STYLES,
        ...chains[dominantChainId as keyof typeof chains],
      }
    }

    console.log(`[v0] No chain breakdown data, defaulting to Ethereum`)
    return { chainId: 1 as keyof typeof CHAIN_STYLES, ...chains[1] }
  }, [data])

  const CHAIN_STYLES = {
    1: {
      name: "Ethereum",
      color: "#627EEA",
      gradient: "linear-gradient(135deg, #627EEA 0%, #8B9FEF 100%)",
    },
    8453: {
      name: "Base",
      color: "#0052FF",
      gradient: "linear-gradient(135deg, #0052FF 0%, #3B7FFF 100%)",
    },
    137: {
      name: "Polygon",
      color: "#8247E5",
      gradient: "linear-gradient(135deg, #8247E5 0%, #A879FF 100%)",
    },
    42161: {
      name: "Arbitrum",
      color: "#12AAFF",
      gradient: "linear-gradient(135deg, #12AAFF 0%, #28A0F0 100%)",
    },
    999: {
      name: "HyperEVM",
      color: "#0D3D3D",
      gradient: "linear-gradient(135deg, #0D5F5F 0%, #1A8A8A 100%)",
    },
  } as const

  const chainStyle = CHAIN_STYLES[dominantChain.chainId] || CHAIN_STYLES[1]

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

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-foreground"
    if (score >= 50) return "text-foreground-90"
    return "text-foreground-70"
  }

  const skillLevel = getSkillLevel(chainScore)

  const hasTopToken =
    data?.tokens?.topTokensByTransactionCount?.[0]?.symbol &&
    data.tokens.topTokensByTransactionCount[0].symbol !== "N/A" &&
    !data.tokens.topTokensByTransactionCount[0].symbol.startsWith("0x")

  const insights = [
    {
      label: "TRANSACTIONS",
      value: data?.transactions?.totalTransactions || 0,
      icon: Activity,
    },
    ...(hasTopToken
      ? [
          {
            label: "TOP TOKEN",
            value:
              data?.tokens?.topTokensByTransactionCount?.[0]?.name ||
              data?.tokens?.topTokensByTransactionCount?.[0]?.symbol ||
              "",
            suffix: ` (${data?.tokens?.topTokensByTransactionCount?.[0]?.transactionCount || 0}x)`,
            icon: TrendingUp,
          },
        ]
      : []),
    {
      label: "VOLUME",
      value: Number.parseFloat(data?.transactions?.totalValueTransferredUSD || "0"),
      prefix: "$",
      icon: ArrowDownRight,
    },
    {
      label: "GAS SPENT",
      value: Number.parseFloat(data?.summary?.totalGasSpentUSD || "0"),
      prefix: "$",
      icon: Flame,
    },
    {
      label: "ACTIVE DAYS",
      value: `${data?.summary?.totalDaysActive || 0}/365`,
      icon: Calendar,
    },
    {
      label: "MOST ACTIVE",
      value: data?.summary?.mostActiveDayOfWeek || "N/A",
      icon: Zap,
    },
    {
      label: "BIGGEST TX",
      value: data?.transactions?.largestTransaction?.valueUSD
        ? `$${formatCurrency(Number.parseFloat(data.transactions.largestTransaction.valueUSD))}`
        : "N/A",
      icon: DollarSign,
    },
    {
      label: "INTERACTIONS",
      value: data?.social?.uniqueWalletsInteractedWith || 0,
      icon: Users,
    },
  ]

  const CardFront = () => (
    <div className="h-full flex flex-col justify-between relative z-10">
      <div className="space-y-2">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-foreground-60 leading-none">
          2025 Wrapped
        </p>
        <h1 className="text-3xl font-black uppercase tracking-tight leading-tight">
          {address ? formatAddress(address) : "Onchain User"}
        </h1>
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div className="text-center space-y-6">
          <div className="relative mx-auto" data-score-circle-wrapper>
            <div
              className="w-48 h-48 border-8 border-foreground rounded-full relative overflow-hidden bg-crosshatch-light flex items-center justify-center"
              data-score-circle
            >
              <div
                className="absolute inset-0 opacity-10 pointer-events-none"
                style={{
                  background: `radial-gradient(circle, var(--foreground) 0%, transparent 70%)`,
                }}
              />
              <div className="flex flex-col items-center justify-center gap-2 relative z-10">
                <div className={`text-6xl font-black leading-none ${getScoreColor(chainScore)}`}>{animatedScore}</div>
                <p className="text-sm font-bold uppercase tracking-wider opacity-60 leading-none">Score</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="border-2 border-foreground rounded-lg p-4 bg-background-80">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-mono uppercase tracking-widest opacity-60">Skill Level</p>
            <p className="text-xl font-black uppercase tracking-wide">{skillLevel}</p>
          </div>
          <div className="h-2 border-2 border-foreground rounded overflow-hidden bg-background">
            <div
              className="h-full transition-all duration-1500 ease-out bg-foreground"
              style={{
                width: `${animatedScore}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )

  const CardBack = () => (
    <div className="h-full flex flex-col relative z-10">
      <div className="space-y-2 mb-6">
        <h2 className="text-2xl font-black uppercase tracking-tight">Onchain Insights</h2>
        <p className="text-xs font-mono uppercase tracking-wider opacity-60">2025 Activity Breakdown</p>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto scrollbar-thin">
        {insights.map((insight) => (
          <div
            key={insight.label}
            className="border-2 border-foreground rounded-lg p-3 bg-background-80 hover:bg-secondary transition-all overflow-hidden"
          >
            <div className="flex items-start gap-2 mb-2">
              <insight.icon className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={2.5} />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider leading-tight">
                {insight.label}
              </span>
            </div>
            <div className="space-y-0.5 overflow-hidden">
              <span className="text-lg font-black block break-words overflow-wrap-anywhere leading-tight">
                {insight.prefix}
                {typeof insight.value === "string"
                  ? insight.value
                  : insight.prefix === "$"
                    ? formatCurrency(insight.value)
                    : insight.value.toLocaleString()}
                {insight.suffix}
              </span>
              {insight.description && (
                <p className="text-[10px] font-mono opacity-50 truncate">{insight.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  const CardWrapper = ({ children, isFront }: { children: React.ReactNode; isFront: boolean }) => (
    <div
      data-card-side={isFront ? "front" : "back"}
      className="absolute inset-0 bg-[#f1f5f9] border-4 border-foreground rounded-3xl p-8 overflow-visible shadow-2xl [backface-visibility:hidden]"
      style={{
        transform: isFront ? "rotateY(0deg)" : "rotateY(180deg)",
        backgroundColor: "#f1f5f9",
        minHeight: "100%",
      }}
    >
      <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-foreground opacity-30" />
      <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-foreground opacity-30" />
      <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-foreground opacity-30" />
      <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-foreground opacity-30" />
      <div className="absolute inset-0 bg-hatch opacity-[0.02] pointer-events-none" />
      {children}
    </div>
  )

  useEffect(() => {
    console.log("[v0] [PokemonCard] Rendering with data:", {
      hasData: !!data,
      score: data?.summary?.chainScore,
      transactions: data?.transactions?.totalTransactions,
      dominantChain: dominantChain.name,
      address: address,
    })
  }, [data, dominantChain, address])

  useEffect(() => {
    console.log("[v0] [PokemonCard] Skill level calculated:", {
      score: chainScore,
      level: skillLevel,
      animatedScore,
    })
  }, [chainScore, skillLevel, animatedScore])

  return (
    <div
      data-pokemon-card
      className="w-full max-w-[400px] mx-auto [perspective:1000px] cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        data-card-container
        className="relative w-full aspect-[2/3] transition-transform duration-700 ease-in-out [transform-style:preserve-3d]"
        style={{
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        <CardWrapper isFront={true}>
          <CardFront />
        </CardWrapper>

        <CardWrapper isFront={false}>
          <CardBack />
        </CardWrapper>
      </div>
    </div>
  )
}
