"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Flame, TrendingDown, DollarSign } from "lucide-react"

interface GasSectionProps {
  data: OnchainWrappedData
}

export function GasSection({ data }: GasSectionProps) {
  const gasStats = {
    totalSpent: (Number(data?.summary?.totalGasSpentETH || 0) / 1e18).toFixed(4),
    averageGwei: (Number(data?.transactions?.averageGasPrice || 0) / 1e9).toFixed(1),
    savedAmount: "0.08",
    efficiency: "94%",
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Gas Stats</h2>
        <p className="text-muted-foreground">Your fuel for onchain operations</p>
      </div>

      <Card className="p-12 text-center space-y-6 bg-gradient-to-br from-card to-card/50 backdrop-blur">
        <Flame className="w-16 h-16 text-primary mx-auto" />
        <div>
          <div className="text-7xl font-bold text-primary">{gasStats.totalSpent} ETH</div>
          <p className="text-lg text-muted-foreground mt-3">Total Gas Spent in 2025</p>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <TrendingDown className="w-8 h-8 text-chart-2 mx-auto" />
          <div>
            <div className="text-3xl font-bold text-chart-2">{gasStats.averageGwei}</div>
            <p className="text-sm text-muted-foreground mt-1">Avg Gwei</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <DollarSign className="w-8 h-8 text-chart-3 mx-auto" />
          <div>
            <div className="text-3xl font-bold text-chart-3">{gasStats.savedAmount} ETH</div>
            <p className="text-sm text-muted-foreground mt-1">Gas Saved</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-3 bg-card/50 backdrop-blur">
          <Flame className="w-8 h-8 text-chart-4 mx-auto" />
          <div>
            <div className="text-3xl font-bold text-chart-4">{gasStats.efficiency}</div>
            <p className="text-sm text-muted-foreground mt-1">Efficiency</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
