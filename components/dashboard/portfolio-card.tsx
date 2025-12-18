"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { Coins } from "lucide-react"

interface PortfolioCardProps {
  data: WrappedData | null // Allow null data to prevent type errors
}

export function PortfolioCard({ data }: PortfolioCardProps) {
  const tokens = data?.tokens?.topTokensByVolume || [] // Added optional chaining for data
  const topTokens = tokens.slice(0, 5)

  if (topTokens.length === 0) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "200ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground" />
          <h2 className="text-xl font-bold uppercase tracking-wider">TOKEN PORTFOLIO</h2>
          <div className="h-px flex-1 bg-foreground" />
        </div>
        <div className="text-center py-12 border-2 border-dashed border-foreground/30">
          <Coins className="w-12 h-12 mx-auto mb-3 opacity-30" strokeWidth={2} />
          <p className="font-mono text-sm uppercase tracking-wider opacity-50">NO TOKEN ACTIVITY DETECTED</p>
        </div>
      </div>
    )
  }

  return (
    <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "200ms" }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3 flex-1">
          <div className="h-px flex-1 bg-foreground" />
          <h2 className="text-xl font-bold uppercase tracking-wider">TOKEN PORTFOLIO</h2>
          <div className="h-px flex-1 bg-foreground" />
        </div>
        <span className="text-annotation ml-4">{data?.tokens?.uniqueTokensInteracted || tokens.length} ASSETS</span>
      </div>

      <div className="space-y-3">
        {topTokens.map((token, index) => (
          <div
            key={token.address || token.symbol}
            className="flex items-center justify-between border-2 border-foreground p-4 hover:bg-crosshatch-light transition-all duration-300 cursor-pointer group relative"
            style={{ animationDelay: `${(index + 3) * 100}ms` }}
          >
            {/* Ranking number */}
            <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-foreground border-2 border-foreground flex items-center justify-center">
              <span className="text-xs font-black text-background">{index + 1}</span>
            </div>

            <div className="flex items-center gap-4 ml-4">
              {token.imageUrl ? (
                <img
                  src={token.imageUrl || "/placeholder.svg"}
                  alt={token.symbol}
                  className="w-12 h-12 border-2 border-foreground"
                />
              ) : (
                <div className="w-12 h-12 border-2 border-foreground bg-hatch flex items-center justify-center">
                  <span className="text-sm font-black">{token.symbol.slice(0, 2)}</span>
                </div>
              )}
              <div>
                <p className="font-bold text-lg uppercase tracking-wide">{token.name || token.symbol}</p>
                <p className="text-xs font-mono uppercase tracking-wider opacity-60">{token.symbol}</p>
              </div>
            </div>

            <div className="text-right">
              <p className="font-black text-lg">{token.transactionCount} TXN</p>
              <p className="text-sm font-mono">
                ${Number.parseFloat(token.volumeUSD).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
