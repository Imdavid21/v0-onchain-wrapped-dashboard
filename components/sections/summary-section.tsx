"use client"

import { useState } from "react"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Share2, Download, Sparkles } from "lucide-react"
import { shareToTwitter, shareToFarcaster, downloadWrappedPDF } from "@/lib/utils/share"

interface SummarySectionProps {
  data: OnchainWrappedData
}

export function SummarySection({ data }: SummarySectionProps) {
  const [isSharing, setIsSharing] = useState(false)

  const chainScore = data?.summary?.chainScore || 0
  const mostActiveMonth = data?.summary?.mostActiveMonth || "N/A"

  const summary = {
    engagementScore: chainScore,
    rank:
      chainScore >= 91
        ? "LEGENDARY"
        : chainScore >= 71
          ? "ELITE"
          : chainScore >= 51
            ? "EXPERT"
            : chainScore >= 31
              ? "SKILLED"
              : chainScore >= 11
                ? "BEGINNER"
                : "NPC",
    totalValue: "$7,127",
    yearHighlight: `Most active during ${mostActiveMonth}`,
  }

  const handleShare = async (platform: "twitter" | "farcaster") => {
    setIsSharing(true)
    try {
      if (platform === "twitter") {
        await shareToTwitter(data)
      } else {
        await shareToFarcaster(data)
      }
    } catch (error) {
      console.error("[v0] Error sharing:", error)
    } finally {
      setIsSharing(false)
    }
  }

  const handleDownload = async () => {
    try {
      await downloadWrappedPDF(data)
    } catch (error) {
      console.error("[v0] Error downloading:", error)
    }
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Your 2025 Score</h2>
        <p className="text-muted-foreground">Here's how you did</p>
      </div>

      <Card className="p-12 text-center space-y-8 bg-gradient-to-br from-primary/30 via-card to-chart-4/20 backdrop-blur">
        <Sparkles className="w-16 h-16 text-primary mx-auto animate-pulse-glow" />
        <div>
          <div className="text-8xl font-bold text-primary animate-scale-in">{summary.engagementScore}</div>
          <p className="text-2xl text-muted-foreground mt-4">Chain Engagement Score</p>
        </div>
        <div className="inline-block px-6 py-3 bg-primary/20 rounded-full">
          <span className="text-xl font-bold text-primary">{summary.rank}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 text-center space-y-2 bg-card/50 backdrop-blur">
          <p className="text-sm text-muted-foreground">Total Portfolio Value</p>
          <div className="text-4xl font-bold text-chart-2">{summary.totalValue}</div>
        </Card>

        <Card className="p-6 text-center space-y-2 bg-card/50 backdrop-blur">
          <p className="text-sm text-muted-foreground">Year Highlight</p>
          <div className="text-xl font-bold text-chart-3">{summary.yearHighlight}</div>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="lg" className="gap-2" disabled={isSharing}>
              <Share2 className="w-4 h-4" />
              Share Your Wrapped
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => handleShare("twitter")}>Share on Twitter</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare("farcaster")}>Share on Farcaster</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button size="lg" variant="outline" className="gap-2 bg-transparent" onClick={handleDownload}>
          <Download className="w-4 h-4" />
          Download Report
        </Button>
      </div>
    </div>
  )
}
