"use client"

import { Card } from "@/components/ui/card"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { formatTransactionCount } from "@/lib/utils/format"

interface WrappedCardProps {
  data: OnchainWrappedData
}

export function WrappedCard({ data }: WrappedCardProps) {
  return (
    <div className="w-full max-w-2xl mx-auto animate-blueprint-fade">
      <Card className="technical-border p-8 md:p-12 relative overflow-hidden bg-blueprint-paper">
        {/* Blueprint grid background */}
        <div className="absolute inset-0 opacity-5">
          <div className="blueprint-grid" />
        </div>

        {/* Card content */}
        <div className="relative z-10 space-y-8">
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">
              ONCHAIN WRAPPED 2025
            </div>
            <h2 className="text-4xl font-bold uppercase tracking-wider text-blueprint-blue">Your Year On Base</h2>
            <div className="text-sm font-mono text-blueprint-blue/80">
              {data.walletAddress.slice(0, 6)}...{data.walletAddress.slice(-4)}
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-6">
            {/* Total Transactions */}
            <div className="space-y-2">
              <div className="text-5xl font-bold text-blueprint-blue">
                {formatTransactionCount(data.transactions?.totalTransactions || 0)}
              </div>
              <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">TRANSACTIONS</div>
              <div className="h-1 w-full bg-blueprint-blue/20">
                <div className="h-full bg-blueprint-blue w-3/4" />
              </div>
            </div>

            {/* Chain Score */}
            <div className="space-y-2">
              <div className="text-5xl font-bold text-blueprint-blue">{data.summary?.chainScore || "0"}</div>
              <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">CHAIN SCORE</div>
              <div className="h-1 w-full bg-blueprint-blue/20">
                <div className="h-full bg-blueprint-blue" style={{ width: `${data.summary?.chainScore || 0}%` }} />
              </div>
            </div>

            {/* NFTs */}
            <div className="space-y-2">
              <div className="text-5xl font-bold text-blueprint-blue">{data.nfts?.totalNFTsMinted || "0"}</div>
              <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">NFTS MINTED</div>
              <div className="h-1 w-full bg-blueprint-blue/20">
                <div className="h-full bg-blueprint-blue w-2/3" />
              </div>
            </div>

            {/* Gas Spent */}
            <div className="space-y-2">
              <div className="text-5xl font-bold text-blueprint-blue">
                ${data.summary?.totalGasSpentUSD?.split(",")[0] || "0"}
              </div>
              <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">GAS SPENT (USD)</div>
              <div className="h-1 w-full bg-blueprint-blue/20">
                <div className="h-full bg-blueprint-blue w-1/2" />
              </div>
            </div>
          </div>

          {/* Highlights */}
          <div className="space-y-4">
            <div className="h-px bg-blueprint-blue/20" />

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="space-y-1">
                <div className="text-2xl font-bold text-blueprint-blue">
                  {data.tokens?.uniqueTokensInteracted || "0"}
                </div>
                <div className="text-xs font-mono uppercase tracking-wider text-blueprint-blue/60">Tokens</div>
              </div>

              <div className="space-y-1">
                <div className="text-2xl font-bold text-blueprint-blue">{data.defi?.totalProtocolsUsed || "0"}</div>
                <div className="text-xs font-mono uppercase tracking-wider text-blueprint-blue/60">Protocols</div>
              </div>

              <div className="space-y-1">
                <div className="text-2xl font-bold text-blueprint-blue">{data.summary?.totalDaysActive || "0"}</div>
                <div className="text-xs font-mono uppercase tracking-wider text-blueprint-blue/60">Active Days</div>
              </div>
            </div>
          </div>

          {/* Top Achievement */}
          {data.milestones && data.milestones.length > 0 && (
            <div className="space-y-3">
              <div className="h-px bg-blueprint-blue/20" />

              <div className="text-center space-y-2">
                <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/60">
                  TOP ACHIEVEMENT
                </div>
                <div className="text-4xl">{data.milestones[0].icon}</div>
                <div className="text-lg font-bold uppercase text-blueprint-blue">{data.milestones[0].title}</div>
                <div className="text-sm text-blueprint-blue/80">{data.milestones[0].description}</div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-center space-y-2 pt-4">
            <div className="h-px bg-blueprint-blue/20" />
            <div className="text-xs font-mono uppercase tracking-widest text-blueprint-blue/40">
              BASE · 2025 · ONCHAIN WRAPPED
            </div>
          </div>

          {/* Corner brackets decoration */}
          <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-blueprint-blue/30" />
          <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-blueprint-blue/30" />
          <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-blueprint-blue/30" />
          <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-blueprint-blue/30" />
        </div>
      </Card>
    </div>
  )
}
