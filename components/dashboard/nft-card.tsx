"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { ImageIcon, Send, Plus, Flame } from "lucide-react"

interface NFTCardProps {
  data: WrappedData | null // Allow null data to prevent type errors
}

export function NFTCard({ data }: NFTCardProps) {
  const nfts = data?.nfts // Added optional chaining

  if (!nfts) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "400ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground" />
          <h2 className="text-xl font-bold uppercase tracking-wider">NFT ACTIVITY</h2>
          <div className="h-px flex-1 bg-foreground" />
        </div>
        <div className="text-center py-12 border-2 border-dashed border-foreground/30">
          <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30" strokeWidth={2} />
          <p className="font-mono text-sm uppercase tracking-wider opacity-50">NO NFT ACTIVITY DETECTED</p>
        </div>
      </div>
    )
  }

  const totalActivity = (nfts.totalNFTsMinted || 0) + (nfts.totalNFTsReceived || 0) + (nfts.totalNFTsSent || 0)

  if (totalActivity === 0) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "400ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground" />
          <h2 className="text-xl font-bold uppercase tracking-wider">NFT ACTIVITY</h2>
          <div className="h-px flex-1 bg-foreground" />
        </div>
        <div className="text-center py-12 border-2 border-dashed border-foreground/30">
          <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30" strokeWidth={2} />
          <p className="font-mono text-sm uppercase tracking-wider opacity-50">NO NFT ACTIVITY DETECTED</p>
        </div>
      </div>
    )
  }

  return (
    <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "400ms" }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-foreground" />
        <h2 className="text-xl font-bold uppercase tracking-wider">NFT ACTIVITY</h2>
        <div className="h-px flex-1 bg-foreground" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="border-2 border-foreground p-4 text-center space-y-2 hover:bg-hatch transition-colors duration-300 cursor-pointer group relative">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-8 border-r-8 border-foreground/20" />
          <Plus className="w-8 h-8 mx-auto" strokeWidth={2.5} />
          <p className="text-4xl font-black">{nfts.totalNFTsMinted}</p>
          <p className="text-xs font-mono font-bold uppercase tracking-widest opacity-60">MINTED</p>
        </div>

        <div className="border-2 border-foreground p-4 text-center space-y-2 hover:bg-hatch transition-colors duration-300 cursor-pointer group relative">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-8 border-r-8 border-foreground/20" />
          <ImageIcon className="w-8 h-8 mx-auto" strokeWidth={2.5} />
          <p className="text-4xl font-black">{nfts.totalNFTsReceived}</p>
          <p className="text-xs font-mono font-bold uppercase tracking-widest opacity-60">RECEIVED</p>
        </div>

        <div className="border-2 border-foreground p-4 text-center space-y-2 hover:bg-hatch transition-colors duration-300 cursor-pointer group relative">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-8 border-r-8 border-foreground/20" />
          <Send className="w-8 h-8 mx-auto" strokeWidth={2.5} />
          <p className="text-4xl font-black">{nfts.totalNFTsSent}</p>
          <p className="text-xs font-mono font-bold uppercase tracking-widest opacity-60">SENT</p>
        </div>

        <div className="border-2 border-foreground p-4 text-center space-y-2 hover:bg-hatch transition-colors duration-300 cursor-pointer group relative">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-8 border-r-8 border-foreground/20" />
          <Flame className="w-8 h-8 mx-auto" strokeWidth={2.5} />
          <p className="text-4xl font-black">{nfts.totalNFTsBurned}</p>
          <p className="text-xs font-mono font-bold uppercase tracking-widest opacity-60">BURNED</p>
        </div>
      </div>

      {/* Collections summary */}
      <div className="mt-4 pt-4 border-t-2 border-foreground flex items-center justify-between">
        <span className="text-annotation">COLLECTIONS</span>
        <span className="font-black text-2xl">{nfts.uniqueCollectionsInteracted}</span>
      </div>

      {/* Top collections */}
      {nfts.topCollections && nfts.topCollections.length > 0 && (
        <div className="mt-4 space-y-3">
          <p className="text-annotation">TOP COLLECTIONS</p>
          <div className="grid grid-cols-2 gap-3">
            {nfts.topCollections.slice(0, 4).map((collection) => (
              <div
                key={collection.address}
                className="flex items-center gap-2 border-2 border-foreground p-3 hover:bg-crosshatch-light transition-colors duration-200 cursor-pointer"
              >
                {collection.imageUrl ? (
                  <img
                    src={collection.imageUrl || "/placeholder.svg"}
                    alt={collection.name}
                    className="w-10 h-10 border-2 border-foreground"
                  />
                ) : (
                  <div className="w-10 h-10 border-2 border-foreground bg-hatch" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold uppercase truncate">{collection.name}</p>
                  <p className="text-xs font-mono">({collection.itemCount})</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
