"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Landmark, Repeat, PiggyBank } from "lucide-react"

interface DeFiSectionProps {
  data: OnchainWrappedData
}

export function DeFiSection({ data }: DeFiSectionProps) {
  const defiStats = {
    protocolsUsed: data.defi.totalProtocolsUsed,
    totalSwaps: 34,
    volumeSwapped: data.defi.totalValueSwapped || "$4,280",
    favoriteProtocol: data.defi.topProtocols[0]?.protocolName || "None",
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">DeFi Journey</h2>
        <p className="text-muted-foreground">Your decentralized finance activity</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 text-center space-y-4 bg-card/50 backdrop-blur">
          <Landmark className="w-10 h-10 text-primary mx-auto" />
          <div>
            <div className="text-5xl font-bold text-primary">{defiStats.protocolsUsed}</div>
            <p className="text-sm text-muted-foreground mt-2">Protocols Used</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-4 bg-card/50 backdrop-blur">
          <Repeat className="w-10 h-10 text-chart-2 mx-auto" />
          <div>
            <div className="text-5xl font-bold text-chart-2">{defiStats.totalSwaps}</div>
            <p className="text-sm text-muted-foreground mt-2">Total Swaps</p>
          </div>
        </Card>

        <Card className="p-6 text-center space-y-4 bg-card/50 backdrop-blur">
          <PiggyBank className="w-10 h-10 text-chart-3 mx-auto" />
          <div>
            <div className="text-4xl font-bold text-chart-3">{defiStats.volumeSwapped}</div>
            <p className="text-sm text-muted-foreground mt-2">Volume Swapped</p>
          </div>
        </Card>
      </div>

      <Card className="p-10 text-center space-y-4 bg-gradient-to-br from-primary/20 to-card backdrop-blur">
        <p className="text-sm text-muted-foreground uppercase tracking-widest">Favorite Protocol</p>
        <div className="text-5xl font-bold text-primary">{defiStats.favoriteProtocol}</div>
      </Card>
    </div>
  )
}
