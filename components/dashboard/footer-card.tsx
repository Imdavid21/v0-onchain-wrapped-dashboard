"use client"

import { useState } from "react"
import type { WrappedData } from "@/types/onchain-wrapped"
import { Button } from "@/components/ui/button"
import { Share2, Check, Download } from "lucide-react"
import { shareToTwitter, shareToFarcaster, shareToBaseApp, copyDeepLink, downloadCardAsJPG } from "@/lib/utils/share"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface FooterCardProps {
  data: WrappedData
  address?: string
}

export function FooterCard({ data, address }: FooterCardProps) {
  const [copied, setCopied] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  const handleShareToTwitter = async () => {
    setIsSharing(true)
    try {
      await shareToTwitter(data, address)
    } catch (error) {
      console.error("[v0] Twitter share failed:", error)
    } finally {
      setIsSharing(false)
    }
  }

  const handleShareToFarcaster = async () => {
    setIsSharing(true)
    try {
      await shareToFarcaster(data, address)
    } catch (error) {
      console.error("[v0] Farcaster share failed:", error)
    } finally {
      setIsSharing(false)
    }
  }

  const handleShareToBaseApp = async () => {
    setIsSharing(true)
    try {
      await shareToBaseApp(data, address)
    } catch (error) {
      console.error("[v0] Base App share failed:", error)
    } finally {
      setIsSharing(false)
    }
  }

  const handleCopyLink = async () => {
    if (!address) return

    const success = await copyDeepLink(address)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleSaveImage = async (side: "front" | "back" | "both") => {
    setIsDownloading(true)
    setDownloadError(null)
    try {
      console.log(`[v0] Saving ${side} as JPG`)
      await downloadCardAsJPG(address, side)
      console.log("[v0] Download successful")
    } catch (error) {
      console.error("[v0] Save image error:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to save image. Please try again."
      setDownloadError(errorMessage)
      setTimeout(() => setDownloadError(null), 5000)
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div
      data-share-results
      className="blueprint-card p-8 animate-blueprint-fade relative"
      style={{ animationDelay: "700ms" }}
    >
      <div className="text-center space-y-6">
        <div className="flex items-center gap-4 justify-center">
          <div className="h-px w-16 bg-foreground" />
          <h2 className="text-2xl font-black uppercase tracking-wider">SHARE RESULTS</h2>
          <div className="h-px w-16 bg-foreground" />
        </div>

        <p className="text-sm font-mono uppercase tracking-wider opacity-60">BROADCAST YOUR ONCHAIN ACTIVITY</p>

        {downloadError && (
          <div className="p-3 border-2 border-red-500 bg-red-50 rounded text-sm text-red-700 font-mono">
            {downloadError}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                disabled={isDownloading || !address}
                className="gap-2 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-5 h-5" strokeWidth={2.5} />
                {isDownloading ? "SAVING..." : "SAVE IMAGE"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              <DropdownMenuItem onClick={() => handleSaveImage("front")}>
                <span className="font-bold">Front Side (Score)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSaveImage("back")}>
                <span className="font-bold">Back Side (Insights)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSaveImage("both")}>
                <span className="font-bold">Both Sides</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                disabled={isSharing}
                className="gap-2 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Share2 className="w-5 h-5" strokeWidth={2.5} />
                {isSharing ? "SHARING..." : "SHARE"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              <DropdownMenuItem onClick={handleShareToTwitter}>
                <span className="font-bold">X (Twitter)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShareToFarcaster}>
                <span className="font-bold">Farcaster</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShareToBaseApp}>
                <span className="font-bold">Base App</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            onClick={handleCopyLink}
            disabled={!address}
            className="gap-2 border-2 border-foreground bg-transparent hover:bg-crosshatch uppercase font-bold tracking-wider transition-all duration-300 px-6 py-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copied ? (
              <Check className="w-5 h-5" strokeWidth={2.5} />
            ) : (
              <Share2 className="w-5 h-5" strokeWidth={2.5} />
            )}
            {copied ? "COPIED" : "COPY LINK"}
          </Button>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t-2 border-dashed border-foreground/30 text-center">
        <p className="text-xs font-mono uppercase tracking-widest opacity-40">
          BUILT ON BASE • POWERED BY GOLDRUSH API • GENERATED {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
