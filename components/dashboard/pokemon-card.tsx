"use client"

import type React from "react"
import Image from "next/image"
import { useEffect, useState } from "react"
import type { WrappedData } from "@/types/onchain-wrapped"
import { Activity, TrendingUp, Flame, Calendar, Zap, Users, DollarSign, ArrowDownRight } from "lucide-react"
import { useName } from "@coinbase/onchainkit/identity"
import { base, mainnet } from "viem/chains"
import { useEnsName } from "wagmi"

interface PokemonCardProps {
  data: WrappedData
  address?: string
  isLoading?: boolean
}

export function PokemonCard({ data, address, isLoading }: PokemonCardProps) {
  const [isFlipped, setIsFlipped] = useState(false)
  const [animatedScore, setAnimatedScore] = useState(0)
  const chainScore = data.summary?.chainScore || 0

  const CHAIN_RANKS: Record<number, string> = {
    1: "ETHical", // Ethereum
    8453: "Based", // Base
    137: "Polyfilled", // Polygon
    42161: "Arbed", // Arbitrum
    999: "Hypurr", // HyperEVM
  }

  const CHAIN_STYLES = {
    1: {
      // Ethereum
      name: "Ethereum",
      logo: "/images/eth-diamond-purple.png",
      logoType: "image" as const,
      gradientFrom: "#627EEA",
      gradientVia: "#8B9FFF",
      gradientTo: "#E8EBFF",
      shineColor: "rgba(98, 126, 234, 0.4)",
    },
    8453: {
      // Base
      name: "Base",
      logo: null,
      logoType: "svg" as const,
      gradientFrom: "#0052FF",
      gradientVia: "#5B8BFF",
      gradientTo: "#E6EFFF",
      shineColor: "rgba(0, 82, 255, 0.4)",
    },
    137: {
      // Polygon
      name: "Polygon",
      logo: "/images/polygon-logo-new.png",
      logoType: "image" as const,
      gradientFrom: "#8247E5",
      gradientVia: "#B47EFF",
      gradientTo: "#F0E6FF",
      shineColor: "rgba(130, 71, 229, 0.4)",
    },
    42161: {
      // Arbitrum
      name: "Arbitrum",
      logo: "/images/arbitrum-logo.png",
      logoType: "image" as const,
      gradientFrom: "#28A0F0",
      gradientVia: "#7BCCFF",
      gradientTo: "#E6F5FF",
      shineColor: "rgba(40, 160, 240, 0.4)",
    },
    999: {
      // HyperEVM
      name: "HyperEVM",
      logo: "/images/hyperevm-dark.png",
      logoType: "image" as const,
      gradientFrom: "#0D5F5F",
      gradientVia: "#1A8A8A",
      gradientTo: "#E0F2F1",
      shineColor: "rgba(13, 95, 95, 0.4)",
    },
  }

  const getDominantChain = () => {
    // Default to Base for now - will be enhanced with actual chain breakdown data
    return { chainId: 8453, ...CHAIN_STYLES[8453] }
  }

  const dominantChain = getDominantChain()

  const { data: ensName, isLoading: isLoadingEnsName } = useEnsName({
    address: address as `0x${string}`,
    chainId: mainnet.id,
  })

  const { data: baseName, isLoading: isLoadingBaseName } = useName({
    address: address as `0x${string}`,
    chain: base,
  })

  const displayName = ensName || baseName
  const isLoadingName = isLoadingEnsName || isLoadingBaseName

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

  const getSkillLevel = (score: number, chainId: number) => {
    const chainRank = CHAIN_RANKS[chainId] || "Based"
    return chainRank
  }

  const getScoreColor = (score: number) => {
    return "text-black"
  }

  const skillLevel = getSkillLevel(chainScore, dominantChain.chainId)

  const hasTopToken =
    data.tokens?.topTokensByTransactionCount?.[0]?.symbol &&
    data.tokens.topTokensByTransactionCount[0].symbol !== "N/A" &&
    !data.tokens.topTokensByTransactionCount[0].symbol.startsWith("0x")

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
            value:
              data.tokens?.topTokensByTransactionCount?.[0]?.name ||
              data.tokens?.topTokensByTransactionCount?.[0]?.symbol ||
              "",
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
      icon: Zap,
    },
    {
      label: "BIGGEST TX",
      value: data.transactions?.largestTransaction?.valueUSD
        ? `$${formatCurrency(Number.parseFloat(data.transactions.largestTransaction.valueUSD))}`
        : "N/A",
      icon: DollarSign,
    },
    {
      label: "INTERACTIONS",
      value: data.social?.uniqueWalletsInteractedWith || 0,
      icon: Users,
    },
  ]

  const BaseLogo = ({ className = "h-4 w-auto" }: { className?: string }) => (
    <svg viewBox="0 0 1280 323.84" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>{`.cls-1 { fill: #0052FF; }`}</style>
      </defs>
      <path d="M447.23,323.58c-25.22,0-49.54-9.22-63.87-33.54h-8.32v26.62h-57.34V0h57.34v115.2h8.32c14.72-25.22,42.24-34.94,67.07-34.94,61.95,0,103.81,49.54,103.81,119.3s-45.95,123.9-107.01,123.9v.13ZM434.82,272.26c35.33,0,60.54-28.93,60.54-70.27s-25.73-70.27-60.54-70.27-59.65,27.52-59.65,70.27,25.22,70.27,59.65,70.27ZM660.22,323.58c-44.03,0-79.87-26.62-79.87-70.27s39.42-67.97,87.17-72.96l67.46-6.91v-12.8c0-19.71-16.13-33.54-44.54-33.54s-42.75,11.9-47.74,29.82h-55.04c5.5-43.65,41.73-76.67,102.78-76.67s97.79,28.42,97.79,83.97v112c0,14.21,1.41,33.92,2.3,39.42v.9h-55.04c-.51-7.81-.51-15.1-.51-22.91h-8.32c-14.21,22.91-39.04,29.82-66.56,29.82l.13.13ZM675.84,280.45c37.63,0,59.26-28.42,59.26-57.34v-11.52l-50.56,6.02c-31.23,3.71-46.34,12.8-46.34,33.02s15.62,29.82,37.63,29.82ZM926.08,323.58c-57.86,0-99.2-28.93-105.6-74.37h56.45c6.4,20.22,27.52,28.93,49.54,28.93s40.83-9.6,40.83-26.62-17.41-21.63-41.34-25.73l-24.32-4.1c-45.95-7.81-74.37-27.14-74.37-68.35s39.42-72.96,94.08-72.96,88.58,24.83,98.18,67.97h-55.04c-6.4-17.02-23.42-23.81-42.75-23.81s-38.53,10.11-38.53,24.32,11.9,19.33,36.74,23.42l24.32,4.1c44.54,7.3,78.46,25.73,78.46,70.27s-40.45,77.18-96.9,77.18l.26-.26ZM1166.59,323.58c-70.66,0-117.5-48.26-117.5-122.11s49.54-121.22,118.02-121.22,112.9,53.25,112.9,123.52v10.11h-174.85c2.82,38.14,29.44,60.54,61.57,60.54s42.75-9.22,50.56-25.22h58.75c-11.9,43.14-54.66,74.37-109.31,74.37h-.13ZM1223.94,175.87c-4.61-30.72-28.93-48.64-57.34-48.64s-55.04,17.41-60.54,48.64h118.02-.13Z" />
      <path
        className="cls-1"
        d="M13.82,316.8c-9.22,0-13.82-4.61-13.82-13.82V100.99c0-9.22,4.61-13.82,13.82-13.82h201.98c9.22,0,13.82,4.61,13.82,13.82v201.98c0,9.22-4.61,13.82-13.82,13.82H13.82Z"
      />
    </svg>
  )

  const CardFront = () => (
    <div className="h-full flex flex-col justify-between relative z-10">
      <div className="space-y-2">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-black/60 leading-none">2025 Wrapped</p>
        <h1 className="text-3xl font-black uppercase tracking-tight leading-tight text-black">
          {isLoadingName ? (
            <span className="opacity-50">Loading...</span>
          ) : displayName ? (
            <span className="lowercase">{displayName}</span>
          ) : address ? (
            formatAddress(address)
          ) : (
            "Onchain User"
          )}
        </h1>
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div className="text-center space-y-6">
          <div className="relative mx-auto" data-score-circle-wrapper>
            <div
              className="w-48 h-48 border-8 border-foreground rounded-full relative overflow-hidden flex items-center justify-center"
              data-score-circle
              style={{
                background: `linear-gradient(135deg, ${dominantChain.gradientFrom} 0%, ${dominantChain.gradientVia} 50%, ${dominantChain.gradientTo} 100%)`,
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 30% 30%, ${dominantChain.shineColor} 0%, transparent 60%)`,
                  animation: "pulse-glow 3s ease-in-out infinite",
                }}
              />
              <div className="absolute inset-0 bg-crosshatch-light opacity-5 pointer-events-none" />
              <div className="flex flex-col items-center justify-center gap-2 relative z-10">
                <div className={`text-6xl font-black leading-none ${getScoreColor(chainScore)}`}>{animatedScore}</div>
                <p className="text-sm font-bold uppercase tracking-wider text-black/60 leading-none">Score</p>
              </div>
            </div>
            <div className="absolute -top-2 -right-2 w-16 h-16 bg-background border-4 border-foreground rounded-full flex items-center justify-center shadow-lg overflow-hidden">
              {dominantChain.logoType === "svg" ? (
                <svg viewBox="0 0 111 111" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-10 h-10">
                  <rect width="111" height="111" rx="22" fill="#0052FF" />
                </svg>
              ) : dominantChain.logo ? (
                <Image
                  src={dominantChain.logo || "/placeholder.svg"}
                  alt={dominantChain.name}
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="border-2 border-foreground rounded-lg p-4 bg-background-80">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-mono uppercase tracking-widest text-black/60">Skill Level</p>
            <p className="text-xl font-black uppercase tracking-wide text-black">{skillLevel}</p>
          </div>
          <div className="h-2 border-2 border-foreground rounded overflow-hidden bg-background">
            <div
              className="h-full transition-all duration-1500 ease-out"
              style={{
                width: `${animatedScore}%`,
                background: `linear-gradient(90deg, ${dominantChain.gradientFrom} 0%, ${dominantChain.gradientVia} 100%)`,
              }}
            />
          </div>
        </div>

        <div className="text-center pt-2">
          <BaseLogo className="h-5 w-auto mx-auto" />
        </div>
      </div>
    </div>
  )

  const CardBack = () => (
    <div className="h-full flex flex-col relative z-10">
      <div className="space-y-2 mb-6">
        <h2 className="text-2xl font-black uppercase tracking-tight text-black">Onchain Insights</h2>
        <p className="text-xs font-mono uppercase tracking-wider text-black/60">2025 Activity Breakdown</p>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto scrollbar-thin">
        {insights.map((insight) => (
          <div
            key={insight.label}
            className="border-2 border-foreground rounded-lg p-3 bg-background-80 hover:bg-secondary transition-all overflow-hidden"
          >
            <div className="flex items-start gap-2 mb-2">
              <insight.icon className="w-4 h-4 flex-shrink-0 mt-0.5 text-black" strokeWidth={2.5} />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider leading-tight text-black">
                {insight.label}
              </span>
            </div>
            <div className="space-y-0.5 overflow-hidden">
              <span className="text-lg font-black block break-words overflow-wrap-anywhere leading-tight text-black">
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
      className="absolute inset-0 bg-white border-4 border-black rounded-3xl p-8 overflow-visible shadow-2xl [backface-visibility:hidden]"
      style={{
        transform: isFront ? "rotateY(0deg)" : "rotateY(180deg)",
        backgroundColor: "#ffffff",
        minHeight: "100%",
      }}
    >
      <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-black opacity-20" />
      <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-black opacity-20" />
      <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-black opacity-20" />
      <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-black opacity-20" />
      <div className="absolute inset-0 bg-hatch opacity-[0.015] pointer-events-none" />
      {children}
    </div>
  )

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
