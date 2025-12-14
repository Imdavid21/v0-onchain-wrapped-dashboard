"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { Trophy, TrendingUp, Users, Shield } from "lucide-react"

interface HighlightsCardProps {
  data: WrappedData
}

export function HighlightsCard({ data }: HighlightsCardProps) {
  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`

  const topRecipient = data.social?.topRecipients?.[0]

  const highlights = [
    {
      icon: Trophy,
      label: "FAVORITE TOKEN",
      value: data.tokens?.favoriteToken?.symbol || "ETH",
      subtitle: "MOST USED ASSET",
    },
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

  return (
    null
