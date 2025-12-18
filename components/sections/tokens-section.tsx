"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Coins, TrendingUp } from "lucide-react"

interface TokensSectionProps {
  data: OnchainWrappedData
}

export function TokensSection({ data }: TokensSectionProps) {
  const tokenStats = {
    uniqueTokens: data?.tokens?.uniqueTokensInteracted || 0,
    topToken: data?.tokens?.favoriteToken?.symbol || "N/A",
    totalValue: "$2,847",
    bestPerformer: "+420%",
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Your Tokens</h2>
        <p className="text-muted-foreground">What you've been hodling</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-8 space-y-6 bg-gradient-to-br from-primary/20 to-card backdrop-blur">
          <Coins className="w-12 h-12 text-primary" />
          <div>
            <div className="text-6xl font-bold">{tokenStats.uniqueTokens}</div>
            <p className="text-lg text-muted-foreground mt-2">Unique Tokens</p>
          </div>
        </Card>

        <Card className="p-8 space-y-6 bg-gradient-to-br from-chart-2/20 to-card backdrop-blur">
          <TrendingUp className="w-12 h-12 text-chart-2" />
          <div>
            <div className="text-5xl font-bold text-chart-2">{tokenStats.bestPerformer}</div>
            <p className="text-lg text-muted-foreground mt-2">Best Performer</p>
          </div>
        </Card>
      </div>

      <Card className="p-8 bg-card/50 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Most Held Token</p>
            <div className="text-4xl font-bold mt-2">{tokenStats.topToken}</div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Total Value</p>
            <div className="text-4xl font-bold text-primary mt-2">{tokenStats.totalValue}</div>
          </div>
        </div>
      </Card>
    </div>
  )
}
