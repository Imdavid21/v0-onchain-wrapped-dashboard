"use client"

import { useState } from "react"
import type { WrappedData } from "@/types/onchain-wrapped"
import { Button } from "@/components/ui/button"
import { Share2, Download, Twitter, Check } from "lucide-react"

interface FooterCardProps {
  data: WrappedData
  address?: string
}

export function FooterCard({ data, address }: FooterCardProps) {
  const [copied, setCopied] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  const shareToTwitter = () => {
    const text =
      `My Onchain Wrapped 2025 on Base:\n\n` +
      `${data.transactions?.totalTransactions || 0} transactions\n` +
      `${data.summary?.totalDaysActive || 0} active days\n` +
      `Chain score: ${data.summary?.chainScore || 0}/100\n\n` +
      `Check yours at onchainwrapped.xyz`

    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, "_blank")
  }

  const downloadReport = async () => {
    setIsDownloading(true)

    try {
      // Simulate processing time for better UX
      await new Promise(resolve => setTimeout(resolve, 1000))

      const report = `
ONCHAIN WRAPPED 2025
====================
Address: ${address || "Unknown"}

SUMMARY
-------
Total Transactions: ${data.transactions?.totalTransactions || 0}
Successful: ${data.transactions?.successfulTransactions || 0}
Failed: ${data.transactions?.failedTransactions || 0}
Active Days: ${data.summary?.totalDaysActive || 0}
Longest Streak: ${data.summary?.longestStreakDays || 0} days

VOLUME
------
Total Transferred: $${data.transactions?.totalValueTransferredUSD || 0}
Gas Spent (ETH): ${data.summary?.totalGasSpentETH || 0}
Gas Spent (USD): $${data.summary?.totalGasSpentUSD || 0}

TOKENS
------
Unique Tokens: ${data.tokens?.uniqueTokensInteracted || 0}
Favorite: ${data.tokens?.favoriteToken?.symbol || "N/A"}

NFTs
----
Minted: ${data.nfts?.totalNFTsMinted || 0}
Collections: ${data.nfts?.uniqueCollectionsOwned || 0}

DEFI
----
Protocols Used: ${data.defi?.totalProtocolsUsed || 0}
Risk Profile: ${data.defi?.riskProfile || "N/A"}

ENGAGEMENT SCORE: ${data.summary?.chainScore || 0}/100

Generated on: ${new Date().toISOString()}
    `.trim()

      const blob = new Blob([report], { type: "text/plain" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "onchain-wrapped-2025.txt"
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setIsDownloading(false)
    }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="blueprint-card p-8 animate-blueprint-fade relative" style={{ animationDelay: "700ms" }}>
      <div className="text-center space-y-6">
        {/* Title with technical dividers */}
        <div className="flex items-center gap-4 justify-center">
          <div className="h-px w-16 bg-foreground" />
          <h2 className="text-2xl font-black uppercase tracking-wider">SHARE RESULTS</h2>
          <div className="h-px w-16 bg-foreground" />
        </div>

        <p className="text-sm font-mono uppercase tracking-wider opacity-60">BROADCAST YOUR ONCHAIN ACTIVITY</p>

        {/* Action buttons with technical styling */}
        <div className="flex flex-wrap justify-center gap-4">
          <Button
            onClick={shareToTwitter}
            className="gap-2 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6"
          >
            <Twitter className="w-5 h-5" strokeWidth={2.5} />
            SHARE ON X
          </Button>

          <Button
            variant="outline"
            onClick={copyLink}
            className="gap-2 border-2 border-foreground bg-transparent hover:bg-crosshatch uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6"
          >
            {copied ? (
              <Check className="w-5 h-5" strokeWidth={2.5} />
            ) : (
              <Share2 className="w-5 h-5" strokeWidth={2.5} />
            )}
            {copied ? "COPIED" : "COPY LINK"}
          </Button>

          <Button
            variant="outline"
            onClick={downloadReport}
            disabled={isDownloading}
            className="gap-2 border-2 border-foreground bg-transparent hover:bg-crosshatch uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <>
                <div className="w-5 h-5 border-2 border-foreground/30 border-t-foreground rounded-full animate-spin" />
                GENERATING...
              </>
            ) : (
              <>
                <Download className="w-5 h-5" strokeWidth={2.5} />
                DOWNLOAD
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Technical footer annotation */}
      <div className="mt-8 pt-6 border-t-2 border-dashed border-foreground/30 text-center">
        <p className="text-xs font-mono uppercase tracking-widest opacity-40">
          BUILT ON BASE • POWERED BY GOLDRUSH API • GENERATED {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
