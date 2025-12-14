"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { ImageIcon, Layers } from "lucide-react"

interface NFTSectionProps {
  data: OnchainWrappedData
}

export function NFTSection({ data }: NFTSectionProps) {
  const nftStats = {
    totalNFTs: data.nfts.totalNFTsMinted + data.nfts.totalNFTsReceived,
    collections: data.nfts.uniqueCollectionsOwned,
    topCollection: data.nfts.topCollections[0]?.name || "None",
    firstMint: data.nfts.firstNFT?.mintDate.toLocaleDateString() || "N/A",
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Your NFTs</h2>
        <p className="text-muted-foreground">Your digital collectibles</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <ImageIcon className="w-10 h-10 text-primary" />
          <div>
            <div className="text-6xl font-bold text-primary">{nftStats.totalNFTs}</div>
            <p className="text-sm text-muted-foreground mt-2">NFTs Collected</p>
          </div>
        </Card>

        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <Layers className="w-10 h-10 text-chart-3" />
          <div>
            <div className="text-6xl font-bold text-chart-3">{nftStats.collections}</div>
            <p className="text-sm text-muted-foreground mt-2">Collections</p>
          </div>
        </Card>
      </div>

      <Card className="p-8 space-y-6 bg-gradient-to-br from-chart-4/20 to-card backdrop-blur">
        <div>
          <p className="text-sm text-muted-foreground">Top Collection</p>
          <div className="text-4xl font-bold mt-2">{nftStats.topCollection}</div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">First Mint</p>
          <div className="text-2xl font-bold text-chart-4 mt-2">{nftStats.firstMint}</div>
        </div>
      </Card>
    </div>
  )
}
