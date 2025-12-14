/**
 * Core analytics engine for computing Wrapped metrics
 */

import type {
  OnchainWrappedData,
  ActivitySummary,
  TransactionAnalytics,
  TokenAnalytics,
  NFTAnalytics,
  DeFiAnalytics,
  SocialAnalytics,
  Milestone,
  WalletTransaction,
  TokenTransfer,
  NFTTransfer,
  NFTBalance,
  TimeRange,
} from "@/types/onchain-wrapped"

export class WrappedAnalytics {
  /**
   * Main entry point: compute all wrapped metrics
   */
  async computeWrapped(
    address: string,
    transactions: WalletTransaction[],
    tokenTransfers: TokenTransfer[],
    nftTransfers: NFTTransfer[],
    nftBalances: NFTBalance[],
    timeRange: TimeRange,
  ): Promise<OnchainWrappedData> {
    // Compute all analytics in parallel
    const [transactionAnalytics, tokenAnalytics, nftAnalytics, defiAnalytics, socialAnalytics] = await Promise.all([
      this.computeTransactionAnalytics(transactions),
      this.computeTokenAnalytics(tokenTransfers, address),
      this.computeNFTAnalytics(nftTransfers, nftBalances, address),
      this.computeDeFiAnalytics(transactions),
      this.computeSocialAnalytics(transactions, tokenTransfers, address),
    ])

    // Compute summary with all data available
    const summary = this.computeActivitySummary(transactions, {
      transactions: transactionAnalytics,
      tokens: tokenAnalytics,
      nfts: nftAnalytics,
      defi: defiAnalytics,
      social: socialAnalytics,
    })

    // Detect milestones
    const milestones = this.computeMilestones({
      walletAddress: address,
      timeRange,
      summary,
      transactions: transactionAnalytics,
      tokens: tokenAnalytics,
      nfts: nftAnalytics,
      defi: defiAnalytics,
      social: socialAnalytics,
      milestones: [],
      topCounterparties: [],
    })

    return {
      walletAddress: address,
      timeRange,
      summary,
      transactions: transactionAnalytics,
      tokens: tokenAnalytics,
      nfts: nftAnalytics,
      defi: defiAnalytics,
      social: socialAnalytics,
      milestones,
      topCounterparties: socialAnalytics.topRecipients,
    }
  }

  computeTransactionAnalytics(transactions: WalletTransaction[]): TransactionAnalytics {
    if (transactions.length === 0) {
      return {
        totalTransactions: 0,
        successfulTransactions: 0,
        failedTransactions: 0,
        averageGasPrice: "0",
        totalValueTransferredUSD: "0",
        transactionsByMonth: [],
        mostActiveDay: { date: "", transactionCount: 0, volumeUSD: "0" },
        transactionTypes: {
          transfers: 0,
          swaps: 0,
          nftMints: 0,
          nftTrades: 0,
          defiInteractions: 0,
          contractDeployments: 0,
          other: 0,
        },
      }
    }

    const successful = transactions.filter((tx) => tx.status === "success")
    const failed = transactions.filter((tx) => tx.status === "failed")

    // Calculate average gas price
    const totalGasPrice = successful.reduce(
      (sum, tx) => sum + (BigInt(tx.gasPrice || "0") * BigInt(tx.gasUsed || "0")) / BigInt(1e9),
      BigInt(0),
    )
    const avgGasPrice = successful.length > 0 ? totalGasPrice / BigInt(successful.length) : BigInt(0)

    // Group by month
    const byMonth: Record<string, { count: number; volume: bigint }> = {}
    transactions.forEach((tx) => {
      const date = new Date(tx.timestamp * 1000)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      if (!byMonth[monthKey]) {
        byMonth[monthKey] = { count: 0, volume: BigInt(0) }
      }
      byMonth[monthKey].count++
      byMonth[monthKey].volume += BigInt(tx.value || "0")
    })

    const transactionsByMonth = Object.entries(byMonth).map(([month, data]) => ({
      month,
      transactionCount: data.count,
      volumeUSD: (Number(data.volume) / 1e18).toFixed(2),
    }))

    // Find most active day
    const byDay: Record<string, { count: number; volume: bigint }> = {}
    transactions.forEach((tx) => {
      const date = new Date(tx.timestamp * 1000).toISOString().split("T")[0]
      if (!byDay[date]) {
        byDay[date] = { count: 0, volume: BigInt(0) }
      }
      byDay[date].count++
      byDay[date].volume += BigInt(tx.value || "0")
    })

    const mostActiveDay = Object.entries(byDay)
      .sort((a, b) => b[1].count - a[1].count)
      .map(([date, data]) => ({
        date,
        transactionCount: data.count,
        volumeUSD: (Number(data.volume) / 1e18).toFixed(2),
      }))[0] || { date: "", transactionCount: 0, volumeUSD: "0" }

    // Categorize transaction types
    const transactionTypes = {
      transfers: transactions.filter((tx) => !tx.methodId || tx.methodId === "0x").length,
      swaps: transactions.filter((tx) => tx.functionName?.toLowerCase().includes("swap")).length,
      nftMints: transactions.filter((tx) => tx.functionName?.toLowerCase().includes("mint")).length,
      nftTrades: transactions.filter((tx) => tx.functionName?.toLowerCase().includes("buy")).length,
      defiInteractions: transactions.filter((tx) => tx.functionName?.toLowerCase().includes("stake")).length,
      contractDeployments: transactions.filter((tx) => !tx.to).length,
      other: 0,
    }
    transactionTypes.other =
      transactions.length -
      Object.values(transactionTypes)
        .filter((_, i) => i < 6)
        .reduce((sum, v) => sum + v, 0)

    return {
      totalTransactions: transactions.length,
      successfulTransactions: successful.length,
      failedTransactions: failed.length,
      averageGasPrice: avgGasPrice.toString(),
      totalValueTransferredUSD: "0",
      transactionsByMonth,
      mostActiveDay,
      transactionTypes,
    }
  }

  computeTokenAnalytics(transfers: TokenTransfer[], address: string): TokenAnalytics {
    if (transfers.length === 0) {
      return {
        uniqueTokensInteracted: 0,
        totalTokensReceived: 0,
        totalTokensSent: 0,
        netTokenFlow: 0,
        topTokensByVolume: [],
        topTokensByTransactionCount: [],
        favoriteToken: { symbol: "N/A", name: "None", address: "", volumeUSD: "0", transactionCount: 0 },
        rareDappInteractions: [],
      }
    }

    const received = transfers.filter((t) => t.to.toLowerCase() === address.toLowerCase())
    const sent = transfers.filter((t) => t.from.toLowerCase() === address.toLowerCase())

    // Group by token
    const tokenData: Record<string, { count: number; volume: bigint; symbol: string; name: string }> = {}

    transfers.forEach((transfer) => {
      const key = transfer.contractAddress
      if (!tokenData[key]) {
        tokenData[key] = { count: 0, volume: BigInt(0), symbol: "TOKEN", name: "Token" }
      }
      tokenData[key].count++
      tokenData[key].volume += BigInt(transfer.value || "0")
    })

    const topTokensByVolume = Object.entries(tokenData)
      .sort((a, b) => (b[1].volume > a[1].volume ? 1 : -1))
      .slice(0, 10)
      .map(([address, data]) => ({
        symbol: data.symbol,
        name: data.name,
        address,
        volumeUSD: "0",
        transactionCount: data.count,
      }))

    const topTokensByTransactionCount = Object.entries(tokenData)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([address, data]) => ({
        symbol: data.symbol,
        name: data.name,
        address,
        volumeUSD: "0",
        transactionCount: data.count,
      }))

    return {
      uniqueTokensInteracted: Object.keys(tokenData).length,
      totalTokensReceived: received.length,
      totalTokensSent: sent.length,
      netTokenFlow: received.length - sent.length,
      topTokensByVolume,
      topTokensByTransactionCount,
      favoriteToken: topTokensByTransactionCount[0] || {
        symbol: "N/A",
        name: "None",
        address: "",
        volumeUSD: "0",
        transactionCount: 0,
      },
      rareDappInteractions: [],
    }
  }

  computeNFTAnalytics(nftTransfers: NFTTransfer[], nftBalances: NFTBalance[], address: string): NFTAnalytics {
    const minted = nftTransfers.filter(
      (t) => t.from === "0x0000000000000000000000000000000000000000" && t.to.toLowerCase() === address.toLowerCase(),
    )
    const received = nftTransfers.filter(
      (t) => t.to.toLowerCase() === address.toLowerCase() && t.from !== "0x0000000000000000000000000000000000000000",
    )
    const sent = nftTransfers.filter((t) => t.from.toLowerCase() === address.toLowerCase())
    const burned = nftTransfers.filter(
      (t) => t.from.toLowerCase() === address.toLowerCase() && t.to === "0x0000000000000000000000000000000000000000",
    )

    // Group by collection
    const collections: Record<string, number> = {}
    nftBalances.forEach((nft) => {
      collections[nft.contractAddress] = (collections[nft.contractAddress] || 0) + 1
    })

    const topCollections = Object.entries(collections)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([address, count]) => ({
        name: "Collection",
        address,
        itemCount: count,
      }))

    const firstNFT = minted.length > 0 ? minted.sort((a, b) => a.timestamp - b.timestamp)[0] : null
    const mostRecentNFT = nftTransfers.length > 0 ? nftTransfers.sort((a, b) => b.timestamp - a.timestamp)[0] : null

    return {
      totalNFTsMinted: minted.length,
      totalNFTsReceived: received.length,
      totalNFTsSent: sent.length,
      totalNFTsBurned: burned.length,
      uniqueCollectionsOwned: Object.keys(collections).length,
      uniqueCollectionsInteracted: new Set(nftTransfers.map((t) => t.contractAddress)).size,
      topCollections,
      firstNFT: firstNFT
        ? {
            collectionName: "Collection",
            tokenId: firstNFT.tokenId,
            name: "NFT",
            mintDate: new Date(firstNFT.timestamp * 1000),
          }
        : null,
      mostRecentNFT: mostRecentNFT
        ? {
            collectionName: "Collection",
            tokenId: mostRecentNFT.tokenId,
            name: "NFT",
            mintDate: new Date(mostRecentNFT.timestamp * 1000),
          }
        : null,
      estimatedNFTPortfolioValueUSD: "0",
    }
  }

  computeDeFiAnalytics(transactions: WalletTransaction[]): DeFiAnalytics {
    const defiTxs = transactions.filter(
      (tx) =>
        tx.functionName?.toLowerCase().includes("swap") ||
        tx.functionName?.toLowerCase().includes("stake") ||
        tx.functionName?.toLowerCase().includes("lend") ||
        tx.functionName?.toLowerCase().includes("borrow"),
    )

    const protocols: Record<string, { count: number; volume: bigint }> = {}

    defiTxs.forEach((tx) => {
      const protocol = tx.to || "Unknown"
      if (!protocols[protocol]) {
        protocols[protocol] = { count: 0, volume: BigInt(0) }
      }
      protocols[protocol].count++
      protocols[protocol].volume += BigInt(tx.value || "0")
    })

    const topProtocols = Object.entries(protocols)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([address, data]) => ({
        protocolName: "Protocol",
        category: "DEX",
        interactionCount: data.count,
        totalVolumeUSD: "0",
      }))

    const riskProfile = defiTxs.length > 50 ? "aggressive" : defiTxs.length > 20 ? "moderate" : "conservative"

    return {
      totalProtocolsUsed: Object.keys(protocols).length,
      topProtocols,
      totalValueSwapped: "0",
      totalLiquidityProvided: "0",
      totalYieldEarned: "0",
      riskProfile,
    }
  }

  computeSocialAnalytics(
    transactions: WalletTransaction[],
    tokenTransfers: TokenTransfer[],
    address: string,
  ): SocialAnalytics {
    const recipients = new Map<string, { count: number; volume: bigint }>()
    const senders = new Map<string, { count: number; volume: bigint }>()

    transactions.forEach((tx) => {
      const isOutgoing = tx.from.toLowerCase() === address.toLowerCase()
      const counterparty = isOutgoing ? tx.to : tx.from

      if (counterparty && counterparty !== address.toLowerCase()) {
        const map = isOutgoing ? recipients : senders
        const data = map.get(counterparty) || { count: 0, volume: BigInt(0) }
        data.count++
        data.volume += BigInt(tx.value || "0")
        map.set(counterparty, data)
      }
    })

    const topRecipients = Array.from(recipients.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([addr, data]) => ({
        address: addr,
        interactionCount: data.count,
        totalVolumeUSD: "0",
      }))

    const topSenders = Array.from(senders.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([addr, data]) => ({
        address: addr,
        interactionCount: data.count,
        totalVolumeUSD: "0",
      }))

    return {
      uniqueWalletsInteractedWith: recipients.size + senders.size,
      topRecipients,
      topSenders,
      communityScore: Math.min(100, (recipients.size + senders.size) * 2),
    }
  }

  computeActivitySummary(transactions: WalletTransaction[], analytics: any): ActivitySummary {
    if (transactions.length === 0) {
      return {
        firstTransactionDate: new Date(),
        lastTransactionDate: new Date(),
        totalDaysActive: 0,
        mostActiveDayOfWeek: "N/A",
        mostActiveMonth: "N/A",
        longestStreakDays: 0,
        totalGasSpentETH: "0",
        totalGasSpentUSD: "0",
        chainScore: 0,
      }
    }

    const sorted = [...transactions].sort((a, b) => a.timestamp - b.timestamp)
    const firstTx = sorted[0]
    const lastTx = sorted[sorted.length - 1]

    const uniqueDays = new Set(transactions.map((tx) => new Date(tx.timestamp * 1000).toISOString().split("T")[0])).size

    const dayOfWeekCounts: Record<string, number> = {}
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    transactions.forEach((tx) => {
      const day = days[new Date(tx.timestamp * 1000).getDay()]
      dayOfWeekCounts[day] = (dayOfWeekCounts[day] || 0) + 1
    })
    const mostActiveDayOfWeek = Object.entries(dayOfWeekCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"

    const monthCounts: Record<string, number> = {}
    transactions.forEach((tx) => {
      const month = new Date(tx.timestamp * 1000).toLocaleString("default", { month: "long" })
      monthCounts[month] = (monthCounts[month] || 0) + 1
    })
    const mostActiveMonth = Object.entries(monthCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"

    const totalGas = transactions.reduce(
      (sum, tx) => sum + (BigInt(tx.gasPrice || "0") * BigInt(tx.gasUsed || "0")) / BigInt(1e18),
      BigInt(0),
    )

    return {
      firstTransactionDate: new Date(firstTx.timestamp * 1000),
      lastTransactionDate: new Date(lastTx.timestamp * 1000),
      totalDaysActive: uniqueDays,
      mostActiveDayOfWeek,
      mostActiveMonth,
      longestStreakDays: 0,
      totalGasSpentETH: totalGas.toString(),
      totalGasSpentUSD: "0",
      chainScore: this.calculateChainScore({ transactions: analytics.transactions, summary: null as any }),
    }
  }

  computeMilestones(data: OnchainWrappedData): Milestone[] {
    const milestones: Milestone[] = []

    // First transaction
    if (data.summary?.firstTransactionDate) {
      milestones.push({
        type: "first_tx",
        title: "First Transaction",
        description: "Your first step onchain",
        date: data.summary.firstTransactionDate,
        icon: "trophy",
        rarity: "common",
      })
    }

    // 100 transactions
    if (data.transactions?.totalTransactions && data.transactions.totalTransactions >= 100) {
      milestones.push({
        type: "tx_count",
        title: "100 Transactions",
        description: "You're getting active!",
        date: new Date(),
        icon: "star",
        rarity: "rare",
      })
    }

    // DeFi explorer
    if (data.defi?.totalProtocolsUsed && data.defi.totalProtocolsUsed >= 3) {
      milestones.push({
        type: "protocol_explorer",
        title: "DeFi Explorer",
        description: "Used multiple DeFi protocols",
        date: new Date(),
        icon: "zap",
        rarity: "rare",
      })
    }

    // NFT collector
    if (data.nfts?.totalNFTsMinted && data.nfts.totalNFTsMinted >= 5) {
      milestones.push({
        type: "nft_count",
        title: "NFT Collector",
        description: "Minted multiple NFTs",
        date: new Date(),
        icon: "crown",
        rarity: "legendary",
      })
    }

    return milestones
  }

  calculateChainScore(data: Partial<OnchainWrappedData>): number {
    let score = 0

    if (data.transactions) {
      score += Math.min(30, data.transactions.totalTransactions / 10)
    }

    if (data.tokens) {
      score += Math.min(20, data.tokens?.uniqueTokensInteracted || 0)
    }

    if (data.nfts) {
      score += Math.min(20, (data.nfts?.uniqueCollectionsOwned || 0) * 4)
    }

    if (data.defi) {
      score += Math.min(15, (data.defi?.totalProtocolsUsed || 0) * 3)
    }

    if (data.social) {
      score += Math.min(15, (data.social?.uniqueWalletsInteractedWith || 0) / 2)
    }

    return Math.min(100, Math.round(score))
  }
}

export async function computeWrappedAnalytics(rawData: any): Promise<OnchainWrappedData> {
  console.log("[v0] Computing analytics for raw data:", {
    address: rawData.address,
    transactionsCount: rawData.transactions?.length || 0,
    tokenBalancesCount: rawData.tokenBalances?.length || 0,
    nftBalancesCount: rawData.nftBalances?.length || 0,
    tokenTransfersCount: rawData.tokenTransfers?.length || 0,
    nftTransfersCount: rawData.nftTransfers?.length || 0,
  })

  try {
    const analytics = new WrappedAnalytics()

    const transactions: WalletTransaction[] = rawData.transactions || []
    const tokenTransfers: TokenTransfer[] = rawData.tokenTransfers || []
    const nftTransfers: NFTTransfer[] = rawData.nftTransfers || []
    const nftBalances: NFTBalance[] = rawData.nftBalances || []

    const timeRange: TimeRange = {
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
      label: "2025",
    }

    // This ensures we use the connected wallet address, not transaction addresses
    const address = rawData.address || "0x0000000000000000000000000000000000000000"

    if (!rawData.address) {
      console.warn("[v0] No address in rawData, using fallback")
    }

    const result = await analytics.computeWrapped(
      address,
      transactions,
      tokenTransfers,
      nftTransfers,
      nftBalances,
      timeRange,
    )

    console.log("[v0] Analytics computed successfully:", {
      walletAddress: result.walletAddress,
      totalTransactions: result.transactions.totalTransactions,
      chainScore: result.summary.chainScore,
      nftsData: {
        totalMinted: result.nfts.totalNFTsMinted,
        totalReceived: result.nfts.totalNFTsReceived,
        uniqueCollections: result.nfts.uniqueCollectionsOwned,
      },
    })

    return result
  } catch (error) {
    console.error("[v0] Error computing analytics:", error)
    const fallbackAddress = rawData.address || "0x0000000000000000000000000000000000000000"
    return {
      walletAddress: fallbackAddress,
      timeRange: {
        startDate: new Date("2025-01-01"),
        endDate: new Date("2025-12-31"),
        label: "2025",
      },
      summary: {
        firstTransactionDate: new Date(),
        lastTransactionDate: new Date(),
        totalDaysActive: 0,
        mostActiveDayOfWeek: "N/A",
        mostActiveMonth: "N/A",
        longestStreakDays: 0,
        totalGasSpentETH: "0",
        totalGasSpentUSD: "0",
        chainScore: 0,
      },
      transactions: {
        totalTransactions: rawData.transactions?.length || 0,
        successfulTransactions: 0,
        failedTransactions: 0,
        averageGasPrice: "0",
        totalValueTransferredUSD: "0",
        transactionsByMonth: [],
        mostActiveDay: { date: "", transactionCount: 0, volumeUSD: "0" },
        transactionTypes: {
          transfers: 0,
          swaps: 0,
          nftMints: 0,
          nftTrades: 0,
          defiInteractions: 0,
          contractDeployments: 0,
          other: 0,
        },
      },
      tokens: {
        uniqueTokensInteracted: 0,
        totalTokensReceived: 0,
        totalTokensSent: 0,
        netTokenFlow: 0,
        topTokensByVolume: [],
        topTokensByTransactionCount: [],
        favoriteToken: { symbol: "N/A", name: "None", address: "", volumeUSD: "0", transactionCount: 0 },
        rareDappInteractions: [],
      },
      nfts: {
        totalNFTsMinted: 0,
        totalNFTsReceived: 0,
        totalNFTsSent: 0,
        totalNFTsBurned: 0,
        uniqueCollectionsOwned: 0,
        uniqueCollectionsInteracted: 0,
        topCollections: [],
        firstNFT: null,
        mostRecentNFT: null,
        estimatedNFTPortfolioValueUSD: "0",
      },
      defi: {
        totalProtocolsUsed: 0,
        topProtocols: [],
        totalValueSwapped: "0",
        totalLiquidityProvided: "0",
        totalYieldEarned: "0",
        riskProfile: "conservative",
      },
      social: {
        uniqueWalletsInteractedWith: 0,
        topRecipients: [],
        topSenders: [],
        communityScore: 0,
      },
      milestones: [],
      topCounterparties: [],
    }
  }
}
