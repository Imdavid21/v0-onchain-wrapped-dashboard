"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { Trophy, TrendingUp, Users, Shield } from "lucide-react"

interface HighlightsCardProps {
  data: WrappedData
  isLoading?: boolean
}

export function HighlightsCard({ data, isLoading }: HighlightsCardProps) {
  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`

  const topRecipient = data.social?.topRecipients?.[0]

  const highlights = [
    ...(data.tokens?.favoriteToken?.symbol &&
    data.tokens.favoriteToken.symbol !== "TOKEN" &&
    !data.tokens.favoriteToken.symbol.startsWith("0x")
      ? [
          {
            icon: Trophy,
            label: "FAVORITE TOKEN",
            value: data.tokens.favoriteToken.symbol,
            subtitle: "MOST USED ASSET",
          },
        ]
      : []),
    {
      icon: TrendingUp,
      label: "PEAK DAY",
      value: (data.summary?.mostActiveDayOfWeek || "SATURDAY").toUpperCase(),
      subtitle: "MOST ACTIVE DAY",
    },
    {
      icon: Users,
      label: "TOP RECIPIENT",
      value: topRecipient
        ? topRecipient.ensName || topRecipient.basename || formatAddress(topRecipient.address)
        : "N/A",
      subtitle: `${topRecipient?.interactionCount || 0} INTERACTIONS`,
    },
    {
      icon: Shield,
      label: "RISK PROFILE",
      value: (data.defi?.riskProfile
        ? data.defi.riskProfile.charAt(0).toUpperCase() + data.defi.riskProfile.slice(1)
        : "MODERATE"
      ).toUpperCase(),
      subtitle: "BASED ON DEFI USAGE",
    },
  ]

  if (isLoading) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "400ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground/30" />
          <h2 className="text-xl font-bold uppercase tracking-wider">HIGHLIGHTS</h2>
          <div className="h-px flex-1 bg-foreground/30" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className="border-2 border-foreground/30 p-4 hover:bg-crosshatch-light/50 transition-all duration-300"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-6 h-6 bg-foreground/10 rounded animate-pulse" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider opacity-60">
                  <div className="h-3 w-20 bg-foreground/10 rounded animate-pulse" />
                </span>
              </div>
              <div className="h-8 w-16 bg-foreground/10 rounded animate-pulse mb-1" />
              <div className="h-3 w-24 bg-foreground/10 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "400ms" }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-foreground" />
        <h2 className="text-xl font-bold uppercase tracking-wider">HIGHLIGHTS</h2>
        <div className="h-px flex-1 bg-foreground" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {highlights.map((highlight, index) => {
          const Icon = highlight.icon
          return (
            <div
              key={highlight.label}
              className="border-2 border-foreground p-4 hover:bg-crosshatch-light transition-all duration-300 cursor-pointer group"
              style={{ animationDelay: `${(index + 5) * 100}ms` }}
            >
              <div className="flex items-center gap-3 mb-3">
                <Icon className="w-6 h-6" strokeWidth={2.5} />
                <span className="text-xs font-mono font-bold uppercase tracking-wider opacity-60">
                  {highlight.label}
                </span>
              </div>
              <p className="text-2xl font-black mb-1">{highlight.value}</p>
              <p className="text-xs font-mono uppercase tracking-wider opacity-50">{highlight.subtitle}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
