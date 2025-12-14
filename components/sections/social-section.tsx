"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Users, ArrowRightLeft, Sparkles } from "lucide-react"

interface SocialSectionProps {
  data: OnchainWrappedData
}

export function SocialSection({ data }: SocialSectionProps) {
  const socialStats = {
    uniqueWallets: data.social.uniqueWalletsInteractedWith,
    topContact:
      data.topCounterparties[0]?.address.slice(0, 6) + "..." + data.topCounterparties[0]?.address.slice(-4) || "N/A",
    interactions: data.social.topRecipients.reduce((sum, r) => sum + r.interactionCount, 0),
    newConnections: data.social.uniqueWalletsInteractedWith,
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Social Graph</h2>
        <p className="text-muted-foreground">Who you've interacted with</p>
      </div>

      <Card className="p-12 text-center space-y-6 bg-gradient-to-br from-chart-4/20 to-card backdrop-blur">
        <Users className="w-16 h-16 text-chart-4 mx-auto" />
        <div>
          <div className="text-7xl font-bold text-chart-4">{socialStats.uniqueWallets}</div>
          <p className="text-lg text-muted-foreground mt-3">Unique Wallets</p>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <ArrowRightLeft className="w-8 h-8 text-primary mx-auto" />
          <div>
            <div className="text-4xl font-bold">{socialStats.interactions}</div>
            <p className="text-sm text-muted-foreground mt-1">Interactions</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <Sparkles className="w-8 h-8 text-chart-2 mx-auto" />
          <div>
            <div className="text-4xl font-bold text-chart-2">{socialStats.newConnections}</div>
            <p className="text-sm text-muted-foreground mt-1">New Connections</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <Users className="w-8 h-8 text-chart-3 mx-auto" />
          <div>
            <div className="text-2xl font-bold text-chart-3 font-mono">{socialStats.topContact}</div>
            <p className="text-sm text-muted-foreground mt-1">Top Contact</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
