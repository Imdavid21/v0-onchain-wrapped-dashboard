import { type NextRequest, NextResponse } from "next/server"
import { AlchemyService } from "@/lib/api/alchemy-service"
import { GoldRushService } from "@/lib/api/goldrush-service"

const alchemyService = new AlchemyService()
const goldRushService = new GoldRushService()

export async function GET(request: NextRequest, { params }: { params: { address: string } }) {
  try {
    const { address } = params

    if (!address) {
      return NextResponse.json({ error: "Address is required" }, { status: 400 })
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid Ethereum address" }, { status: 400 })
    }

    console.log("[API] Fetching wrapped data for address:", address)

    const timeRange = {
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
      label: "2025",
    }

    const [transactions, tokenBalances, nftBalances, tokenTransfers, nftTransfers] = await Promise.all([
      alchemyService
        .getTransactions(address)
        .then((data) => {
          console.log(`[API] Alchemy transactions: ${data.length}`)
          if (data.length === 0) {
            console.log("[API] Alchemy returned no transactions, using GoldRush")
            return goldRushService.getTransactions(address, 8453)
          }
          return data
        })
        .catch((err) => {
          console.error("[API] Alchemy transactions failed, using GoldRush:", err.message)
          return goldRushService.getTransactions(address, 8453)
        }),
      alchemyService
        .getTokenBalances(address)
        .then((data) => {
          console.log(`[API] Alchemy token balances: ${data.length}`)
          if (data.length === 0) {
            console.log("[API] Alchemy returned no tokens, using GoldRush")
            return goldRushService.getTokenBalances(address, 8453)
          }
          return data
        })
        .catch((err) => {
          console.error("[API] Alchemy tokens failed, using GoldRush:", err.message)
          return goldRushService.getTokenBalances(address, 8453)
        }),
      alchemyService
        .getNFTBalances(address)
        .then((data) => {
          console.log(`[API] Alchemy NFT balances: ${data.length}`)
          if (data.length === 0) {
            console.log("[API] Alchemy returned no NFTs, using GoldRush")
            return goldRushService.getNFTBalances(address, 8453)
          }
          return data
        })
        .catch((err) => {
          console.error("[API] Alchemy NFTs failed, using GoldRush:", err.message)
          return goldRushService.getNFTBalances(address, 8453)
        }),
      alchemyService
        .getTokenTransfers(address, timeRange)
        .then((data) => {
          console.log(`[API] Alchemy token transfers: ${data.length}`)
          if (data.length === 0) {
            console.log("[API] Alchemy returned no token transfers, using GoldRush")
            return goldRushService.getTokenTransfers(address, 8453, timeRange)
          }
          return data
        })
        .catch((err) => {
          console.error("[API] Alchemy token transfers failed, using GoldRush:", err.message)
          return goldRushService.getTokenTransfers(address, 8453, timeRange)
        }),
      alchemyService
        .getNFTTransfers(address, timeRange)
        .then((data) => {
          console.log(`[API] Alchemy NFT transfers: ${data.length}`)
          if (data.length === 0) {
            console.log("[API] Alchemy returned no NFT transfers, using GoldRush")
            return goldRushService.getNFTTransfers(address, 8453, timeRange)
          }
          return data
        })
        .catch((err) => {
          console.error("[API] Alchemy NFT transfers failed, using GoldRush:", err.message)
          return goldRushService.getNFTTransfers(address, 8453, timeRange)
        }),
    ])

    console.log(
      "[API] Data fetched - Transactions:",
      transactions.length,
      "Tokens:",
      tokenBalances.length,
      "NFTs:",
      nftBalances.length,
      "Token Transfers:",
      tokenTransfers.length,
      "NFT Transfers:",
      nftTransfers.length,
    )

    const rawData = {
      address,
      transactions,
      tokenBalances,
      nftBalances,
      tokenTransfers,
      nftTransfers,
    }

    return NextResponse.json(rawData)
  } catch (error) {
    console.error("[API] Error in wrapped API route:", error)
    return NextResponse.json(
      { error: "Failed to fetch wrapped data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
