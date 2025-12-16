/**
 * Coinbase Developer Platform (CDP) Data Service Implementation
 * Uses CDP Node JSON-RPC for transaction history and SDK for token balances
 */

import type { IBlockchainDataService } from "./data-service.interface"
import type {
  WalletTransaction,
  TokenBalance,
  NFTBalance,
  TokenTransfer,
  NFTTransfer,
  TimeRange,
} from "@/types/onchain-wrapped"

export class CDPDataService implements IBlockchainDataService {
  private rpcUrl: string
  private networkId = "base-mainnet"
  private maxTransactionsPerRequest = 3 // Start very small
  private readonly MAX_TOTAL_TRANSACTIONS = 500 // Limit total transactions to avoid timeout

  constructor() {
    console.log("[v0] [CDP] Initializing CDP service...")

    const clientApiKey = process.env.CDP_CLIENT_API_KEY

    if (!clientApiKey) {
      throw new Error("CDP_CLIENT_API_KEY must be configured")
    }

    this.rpcUrl = `https://api.developer.coinbase.com/rpc/v1/base/${clientApiKey}`
    console.log("[v0] [CDP] CDP service initialized with RPC URL")
  }

  private async callRPC(method: string, params: any): Promise<any> {
    console.log(`[v0] [CDP] Making RPC call: ${method}`)
    console.log(`[v0] [CDP] Request params:`, JSON.stringify(params, null, 2))

    try {
      const response = await fetch(this.rpcUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method,
          params: [params],
          id: Date.now(),
        }),
      })

      console.log(`[v0] [CDP] Response status: ${response.status}`)

      const data = await response.json()

      console.log(`[v0] [CDP] Full RPC response:`, JSON.stringify(data, null, 2))

      if (data.error) {
        console.error(`[v0] [CDP] RPC error for ${method}:`, data.error)
        throw new Error(data.error.message)
      }

      console.log(`[v0] [CDP] RPC ${method} success`)
      return data.result
    } catch (error) {
      console.error(`[v0] [CDP] RPC ${method} failed:`, error)
      throw error
    }
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [CDP] getTransactions called for:", address)

    const allTransactions: WalletTransaction[] = []
    let pageToken: string | undefined = undefined
    let totalFetched = 0
    let currentPageSize = this.maxTransactionsPerRequest

    try {
      while (totalFetched < this.MAX_TOTAL_TRANSACTIONS) {
        const params: any = {
          networkId: this.networkId,
          address: address.toLowerCase(),
          limit: currentPageSize,
        }

        if (pageToken) {
          params.pageToken = pageToken
        }

        console.log(
          `[v0] [CDP] Fetching transactions page (total so far: ${totalFetched}, page size: ${currentPageSize})...`,
        )

        const result = await this.callRPC("cdp_listAddressTransactions", params)

        if (result?.code !== undefined && result?.message) {
          console.error("[v0] [CDP] gRPC error in result:", result.message)

          if (result.message.includes("received message larger than max")) {
            if (currentPageSize > 1) {
              currentPageSize = Math.max(1, Math.floor(currentPageSize / 2))
              console.log(`[v0] [CDP] Message too large, reducing page size to ${currentPageSize} and retrying...`)
              continue // Retry with smaller page size
            } else {
              console.error("[v0] [CDP] Cannot reduce page size further (already at 1), skipping this address")
              break
            }
          }
          break
        }

        console.log(`[v0] [CDP] Result keys:`, Object.keys(result || {}))
        console.log(`[v0] [CDP] Result.transactions type:`, typeof result?.transactions)
        console.log(`[v0] [CDP] Result.transactions length:`, result?.transactions?.length)

        if (result?.error) {
          console.error("[v0] [CDP] Transaction fetch error:", result.error)
          break
        }

        const transactions = result?.transactions || []
        console.log(`[v0] [CDP] Fetched ${transactions.length} transactions in this page`)

        if (transactions.length === 0) {
          console.log("[v0] [CDP] No transactions found - response might have different structure")
          console.log("[v0] [CDP] Full result object:", JSON.stringify(result, null, 2).substring(0, 1000))
          break
        }

        const transformedTransactions = transactions.map((tx: any) => {
          const ethTx = tx.content?.ethereum || {}
          return {
            hash: ethTx.hash || tx.transactionHash || "",
            from: ethTx.from || "",
            to: ethTx.to || "",
            value: ethTx.value || "0",
            timestamp: tx.blockTimestamp ? new Date(tx.blockTimestamp).getTime() / 1000 : 0,
            blockNumber: ethTx.blockNumber || 0,
            gasUsed: ethTx.gas || "0",
            gasPrice: ethTx.gasPrice || "0",
            status: ethTx.status === "1" || ethTx.status === 1 ? 1 : 0,
            methodId: ethTx.input?.slice(0, 10) || "0x",
            functionName: "",
          }
        })

        allTransactions.push(...transformedTransactions)
        totalFetched += transactions.length

        pageToken = result?.pageToken
        if (!pageToken) {
          console.log("[v0] [CDP] No more pages available")
          break
        }
      }

      console.log(`[v0] [CDP] Total transactions fetched: ${allTransactions.length}`)

      if (allTransactions.length > 0) {
        console.log("[v0] [CDP] First transaction sample:", JSON.stringify(allTransactions[0], null, 2))
      }

      return allTransactions
    } catch (error) {
      console.error("[v0] [CDP] getTransactions error:", error)
      // Return what we have so far instead of empty array
      return allTransactions
    }
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [CDP] getTokenBalances called for:", address)

    try {
      const result = await this.callRPC("cdp_listBalances", {
        networkId: this.networkId,
        address: address.toLowerCase(),
      })

      const balances = result?.balances || []
      console.log(`[v0] [CDP] Fetched ${balances.length} token balances`)

      return balances
        .filter((b: any) => b.type === "ERC20" || b.type === "NATIVE")
        .map((balance: any) => ({
          contractAddress: balance.contractAddress || "0x0000000000000000000000000000000000000000",
          symbol: balance.symbol || "ETH",
          name: balance.name || "Ethereum",
          decimals: balance.decimals || 18,
          balance: balance.amount || "0",
          valueUSD: undefined,
          logo: undefined,
        }))
    } catch (error) {
      console.error("[v0] [CDP] getTokenBalances error:", error)
      return []
    }
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    // Token transfers are included in transaction data
    return []
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    console.log("[v0] [CDP] getNFTBalances called for:", address)

    try {
      const result = await this.callRPC("cdp_listBalances", {
        networkId: this.networkId,
        address: address.toLowerCase(),
      })

      const balances = result?.balances || []
      const nftBalances = balances.filter((b: any) => b.type === "ERC721" || b.type === "ERC1155")

      console.log(`[v0] [CDP] Fetched ${nftBalances.length} NFT balances`)

      return nftBalances.map((nft: any) => ({
        contractAddress: nft.contractAddress || "",
        tokenId: nft.tokenId || "0",
        name: nft.name || "Unknown NFT",
        symbol: nft.symbol || "",
        tokenURI: nft.tokenURI || "",
        imageURL: nft.image || undefined,
        collectionName: nft.collectionName || nft.name || "",
      }))
    } catch (error) {
      console.error("[v0] [CDP] getNFTBalances error:", error)
      return []
    }
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    // NFT transfers are included in transaction data
    return []
  }

  async getENSName(address: string): Promise<string | null> {
    return null
  }

  async getBasename(address: string): Promise<string | null> {
    return null
  }

  async getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null> {
    return null
  }
}
