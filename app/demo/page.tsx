"use client"

import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { SummaryCard } from "@/components/dashboard/summary-card"
import { PortfolioCard } from "@/components/dashboard/portfolio-card"
import { ActivityCard } from "@/components/dashboard/activity-card"
import { NFTCard } from "@/components/dashboard/nft-card"
import { TimelineCard } from "@/components/dashboard/timeline-card"
import { HighlightsCard } from "@/components/dashboard/highlights-card"
import { FooterCard } from "@/components/dashboard/footer-card"
import { WrappedCard } from "@/components/wrapped-card"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"

const DEMO_DATA: OnchainWrappedData = {
  walletAddress: "0xDEMO1234567890123456789012345678901234567890",
  timeRange: {
    startDate: new Date("2025-01-01"),
    endDate: new Date("2025-12-31"),
    label: "2025",
  },
  summary: {
    firstTransactionDate: new Date("2025-01-15"),
    lastTransactionDate: new Date("2025-12-28"),
    totalDaysActive: 127,
    mostActiveDayOfWeek: "Wednesday",
    mostActiveMonth: "October",
    longestStreakDays: 14,
    totalGasSpentETH: "0.47",
    totalGasSpentUSD: "1,847.32",
    chainScore: 87,
  },
  transactions: {
    totalTransactions: 724,
    successfulTransactions: 718,
    failedTransactions: 6,
    averageGasPrice: "0.000012",
    totalValueTransferredUSD: "87,452.18",
    transactionsByMonth: [
      { month: "Jan", transactionCount: 42, volumeUSD: "4,287.50" },
      { month: "Feb", transactionCount: 68, volumeUSD: "7,134.20" },
      { month: "Mar", transactionCount: 91, volumeUSD: "12,847.35" },
      { month: "Apr", transactionCount: 53, volumeUSD: "5,921.08" },
      { month: "May", transactionCount: 77, volumeUSD: "9,287.44" },
      { month: "Jun", transactionCount: 89, volumeUSD: "11,234.67" },
      { month: "Jul", transactionCount: 45, volumeUSD: "4,892.13" },
      { month: "Aug", transactionCount: 62, volumeUSD: "7,458.92" },
      { month: "Sep", transactionCount: 71, volumeUSD: "8,921.45" },
      { month: "Oct", transactionCount: 104, volumeUSD: "14,287.18" },
      { month: "Nov", transactionCount: 82, volumeUSD: "9,847.26" },
      { month: "Dec", transactionCount: 40, volumeUSD: "3,333.00" },
    ],
    mostActiveDay: {
      date: "2025-10-15",
      transactionCount: 23,
      volumeUSD: "4,287.50",
    },
    transactionTypes: {
      transfers: 284,
      swaps: 187,
      nftMints: 42,
      nftTrades: 28,
      defiInteractions: 156,
      contractDeployments: 3,
      other: 24,
    },
  },
  tokens: {
    uniqueTokensInteracted: 47,
    totalTokensReceived: 892,
    totalTokensSent: 734,
    netTokenFlow: 158,
    topTokensByVolume: [
      {
        symbol: "USDC",
        name: "USD Coin",
        address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
        volumeUSD: "42,847.32",
        transactionCount: 187,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        symbol: "ETH",
        name: "Ethereum",
        address: "0x0000000000000000000000000000000000000000",
        volumeUSD: "28,456.18",
        transactionCount: 142,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        symbol: "DEGEN",
        name: "Degen",
        address: "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
        volumeUSD: "8,234.67",
        transactionCount: 93,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
    ],
    topTokensByTransactionCount: [
      {
        symbol: "USDC",
        name: "USD Coin",
        address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
        volumeUSD: "42,847.32",
        transactionCount: 187,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        symbol: "ETH",
        name: "Ethereum",
        address: "0x0000000000000000000000000000000000000000",
        volumeUSD: "28,456.18",
        transactionCount: 142,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        symbol: "DEGEN",
        name: "Degen",
        address: "0x4ed4e862860bed51a9570b96d89af5e1b0efefed",
        volumeUSD: "8,234.67",
        transactionCount: 93,
        imageUrl: "/placeholder.svg?height=40&width=40",
      },
    ],
    favoriteToken: {
      symbol: "USDC",
      name: "USD Coin",
      address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
      volumeUSD: "42,847.32",
      transactionCount: 187,
      imageUrl: "/placeholder.svg?height=40&width=40",
    },
    rareDappInteractions: ["Aerodrome", "BaseSwap", "Moonwell", "Seamless Protocol"],
  },
  nfts: {
    totalNFTsMinted: 42,
    totalNFTsReceived: 18,
    totalNFTsSent: 7,
    totalNFTsBurned: 2,
    uniqueCollectionsOwned: 14,
    uniqueCollectionsInteracted: 23,
    topCollections: [
      {
        name: "Base Gods",
        address: "0x1234567890123456789012345678901234567890",
        itemCount: 8,
        floorPriceETH: "0.12",
        imageUrl: "/placeholder.svg?height=200&width=200",
      },
      {
        name: "Based Punks",
        address: "0x2345678901234567890123456789012345678901",
        itemCount: 5,
        floorPriceETH: "0.08",
        imageUrl: "/placeholder.svg?height=200&width=200",
      },
      {
        name: "OnChain Summer",
        address: "0x3456789012345678901234567890123456789012",
        itemCount: 12,
        floorPriceETH: "0.03",
        imageUrl: "/placeholder.svg?height=200&width=200",
      },
    ],
    firstNFT: {
      collectionName: "Base Gods",
      tokenId: "1247",
      name: "Base God #1247",
      imageUrl: "/placeholder.svg?height=400&width=400",
      mintDate: new Date("2025-01-28"),
    },
    mostRecentNFT: {
      collectionName: "OnChain Summer",
      tokenId: "8942",
      name: "Summer Vibes #8942",
      imageUrl: "/placeholder.svg?height=400&width=400",
      mintDate: new Date("2025-12-15"),
    },
    estimatedNFTPortfolioValueUSD: "2,847.50",
  },
  defi: {
    totalProtocolsUsed: 12,
    topProtocols: [
      {
        protocolName: "Aerodrome",
        category: "DEX",
        interactionCount: 87,
        totalVolumeUSD: "28,456.18",
        logoUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        protocolName: "Moonwell",
        category: "Lending",
        interactionCount: 43,
        totalVolumeUSD: "12,847.32",
        logoUrl: "/placeholder.svg?height=40&width=40",
      },
      {
        protocolName: "BaseSwap",
        category: "DEX",
        interactionCount: 62,
        totalVolumeUSD: "9,234.67",
        logoUrl: "/placeholder.svg?height=40&width=40",
      },
    ],
    totalValueSwapped: "47,284.32",
    totalLiquidityProvided: "8,450.00",
    totalYieldEarned: "1,247.85",
    riskProfile: "moderate",
  },
  social: {
    uniqueWalletsInteractedWith: 247,
    topRecipients: [
      {
        address: "0x4567890123456789012345678901234567890123",
        ensName: "friend.eth",
        basename: "friend.base.eth",
        interactionCount: 34,
        totalVolumeUSD: "4,287.50",
        avatarUrl: "/placeholder.svg?height=48&width=48",
      },
      {
        address: "0x5678901234567890123456789012345678901234",
        basename: "trader.base.eth",
        interactionCount: 28,
        totalVolumeUSD: "3,456.78",
        avatarUrl: "/placeholder.svg?height=48&width=48",
      },
      {
        address: "0x6789012345678901234567890123456789012345",
        ensName: "whale.eth",
        interactionCount: 19,
        totalVolumeUSD: "12,847.32",
        avatarUrl: "/placeholder.svg?height=48&width=48",
      },
    ],
    topSenders: [
      {
        address: "0x7890123456789012345678901234567890123456",
        ensName: "protocol.eth",
        interactionCount: 42,
        totalVolumeUSD: "8,234.67",
        avatarUrl: "/placeholder.svg?height=48&width=48",
      },
      {
        address: "0x8901234567890123456789012345678901234567",
        basename: "rewards.base.eth",
        interactionCount: 37,
        totalVolumeUSD: "2,456.89",
        avatarUrl: "/placeholder.svg?height=48&width=48",
      },
    ],
    communityScore: 82,
  },
  milestones: [
    {
      type: "first_tx",
      title: "Base Pioneer",
      description: "Made your first transaction on Base",
      date: new Date("2025-01-15"),
      icon: "🚀",
      rarity: "common",
    },
    {
      type: "nft_count",
      title: "NFT Collector",
      description: "Collected 25+ NFTs across Base",
      date: new Date("2025-06-20"),
      icon: "🎨",
      rarity: "rare",
    },
    {
      type: "gas_milestone",
      title: "Gas Optimizer",
      description: "Saved $500 in gas fees through optimization",
      date: new Date("2025-08-12"),
      icon: "⚡",
      rarity: "rare",
    },
    {
      type: "protocol_explorer",
      title: "DeFi Adventurer",
      description: "Interacted with 10+ DeFi protocols",
      date: new Date("2025-09-05"),
      icon: "🗺️",
      rarity: "legendary",
    },
    {
      type: "whale_tx",
      title: "Whale Watcher",
      description: "Participated in a $10k+ transaction",
      date: new Date("2025-10-15"),
      icon: "🐋",
      rarity: "legendary",
    },
    {
      type: "streak",
      title: "Consistency Champion",
      description: "Maintained a 14-day active streak",
      date: new Date("2025-11-22"),
      icon: "🔥",
      rarity: "rare",
    },
  ],
  topCounterparties: [
    {
      address: "0x4567890123456789012345678901234567890123",
      ensName: "friend.eth",
      basename: "friend.base.eth",
      interactionCount: 34,
      totalVolumeUSD: "4,287.50",
      avatarUrl: "/placeholder.svg?height=48&width=48",
    },
    {
      address: "0x7890123456789012345678901234567890123456",
      ensName: "protocol.eth",
      interactionCount: 42,
      totalVolumeUSD: "8,234.67",
      avatarUrl: "/placeholder.svg?height=48&width=48",
    },
    {
      address: "0x6789012345678901234567890123456789012345",
      ensName: "whale.eth",
      interactionCount: 19,
      totalVolumeUSD: "12,847.32",
      avatarUrl: "/placeholder.svg?height=48&width=48",
    },
  ],
}

export default function DemoPage() {
  return (
    <div className="min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-6 space-y-8">
        <div className="text-center space-y-3 mb-8 animate-blueprint-fade">
          <h1 className="text-4xl font-bold uppercase tracking-wider">DEMO MODE</h1>
          <p className="text-sm font-mono uppercase tracking-widest opacity-60">
            FULL MOCK DATA PREVIEW - NO WALLET REQUIRED
          </p>
        </div>

        <WrappedCard data={DEMO_DATA} />

        <DashboardHeader address={DEMO_DATA.walletAddress} data={DEMO_DATA} />
        <SummaryCard data={DEMO_DATA} />
        <PortfolioCard data={DEMO_DATA} />
        <ActivityCard data={DEMO_DATA} />
        <NFTCard data={DEMO_DATA} />
        <TimelineCard data={DEMO_DATA} />
        <HighlightsCard data={DEMO_DATA} />
        <FooterCard address={DEMO_DATA.walletAddress} data={DEMO_DATA} />
      </div>
    </div>
  )
}
