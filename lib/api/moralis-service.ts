/**
 * Moralis Data Service for Base network
 * Uses Moralis REST API for wallet history, tokens, and NFTs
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

export class MoralisService implements IBlockchainDataService {
  private apiKey: string
  private baseUrl = "https://deep-index.moralis.io/api/v2.2"
  private chain = "0x2105" // Base Mainnet

  constructor() {
    console.log("[v0] [Moralis] Initializing Moralis service...")

    const moralisApiKey = process.env.MORALIS_API_KEY
    if (!moralisApiKey) {
      throw new Error("MORALIS_API_KEY must be configured")
    }

    this.apiKey = moralisApiKey
    console.log("[v0] [Moralis] Service initialized")
  }

  private async fetchMoralis(endpoint: string, params?: Record<string, string>): Promise<any> {
    const url = new URL(`${this.baseUrl}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => url.searchParams.append(key, value))
    }

    console.log(`[v0] [Moralis] Fetching: ${endpoint}`)

    const response = await fetch(url.toString(), {
      headers: {
        accept: "application/json",
        "X-API-Key": this.apiKey,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      console.error(`[v0] [Moralis] API error:`, error)
      throw new Error(`Moralis API error: ${response.status} ${error}`)
    }

    return response.json()
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [Moralis] Fetching wallet history for:", address)

    try {
      const allTransactions: WalletTransaction[] = []
      let cursor: string | undefined
      const limit = 100 // Moralis max per request
      const maxTransactions = 2000 // Fetch up to 2000 transactions to prevent timeouts
      const maxTime = 25000 // 25 seconds max to prevent timeout
      const startTime = Date.now()

      console.log(`[v0] [Moralis] Fetching up to ${maxTransactions} transactions with pagination...`)

      while (allTransactions.length < maxTransactions) {
        if (Date.now() - startTime > maxTime) {
          console.log(`[v0] [Moralis] Approaching timeout limit, stopping at ${allTransactions.length} transactions`)
          break
        }

        const params: Record<string, string> = {
          chain: this.chain,
          order: "DESC",
          limit: limit.toString(),
        }

        if (cursor) {
          params.cursor = cursor
        }

        const data = await this.fetchMoralis(`/wallets/${address}/history`, params)

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Moralis] No more transactions to fetch")
          break
        }

        const transactions = data.result.map((tx: any) => ({
          hash: tx.hash,
          from: tx.from_address,
          to: tx.to_address || "",
          value: tx.value || "0",
          timestamp: Math.floor(new Date(tx.block_timestamp).getTime() / 1000),
          blockNumber: Number.parseInt(tx.block_number),
          gasUsed: tx.gas_used || "0",
          gasPrice: tx.gas_price || "0",
          status: tx.receipt_status === "1" ? 1 : 0,
          methodId: tx.input?.slice(0, 10) || "0x",
          functionName: tx.decoded_call?.label || "",
        }))

        allTransactions.push(...transactions)
        console.log(`[v0] [Moralis] Fetched ${transactions.length} transactions (total: ${allTransactions.length})`)

        if (!data.cursor) {
          console.log("[v0] [Moralis] No more pages available")
          break
        }

        cursor = data.cursor
      }

      console.log(`[v0] [Moralis] Total transactions fetched: ${allTransactions.length}`)
      return allTransactions
    } catch (error) {
      console.error("[v0] [Moralis] getTransactions error:", error)
      return []
    }
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [Moralis] Getting token balances for:", address)

    try {
      const data = await this.fetchMoralis(`/${address}/erc20`, {
        chain: this.chain,
      })

      console.log(`[v0] [Moralis] Fetched ${data.length || 0} token balances`)

      if (!data || !Array.isArray(data)) return []

      return data
        .filter((token: any) => token.balance !== "0")
        .map((token: any) => ({
          contractAddress: token.token_address,
          symbol: token.symbol || "UNKNOWN",
          name: token.name || "Unknown Token",
          decimals: Number.parseInt(token.decimals || "18"),
          balance: token.balance || "0",
          valueUSD: token.usd_value ? Number.parseFloat(token.usd_value) : undefined,
          logo: token.logo || undefined,
        }))
    } catch (error) {
      console.error("[v0] [Moralis] getTokenBalances error:", error)
      return []
    }
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    console.log("[v0] [Moralis] Getting token transfers for:", address)

    try {
      const allTransfers: TokenTransfer[] = []
      let cursor: string | undefined
      const limit = 100
      const maxTransfers = 1000

      console.log(`[v0] [Moralis] Fetching up to ${maxTransfers} token transfers with pagination...`)

      while (allTransfers.length < maxTransfers) {
        const params: Record<string, string> = {
          chain: this.chain,
          order: "DESC",
          limit: limit.toString(),
        }

        if (cursor) {
          params.cursor = cursor
        }

        const data = await this.fetchMoralis(`/${address}/erc20/transfers`, params)

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Moralis] No more token transfers to fetch")
          break
        }

        const transfers = data.result.map((transfer: any) => ({
          hash: transfer.transaction_hash,
          from: transfer.from_address,
          to: transfer.to_address,
          contractAddress: transfer.address,
          value: transfer.value || "0",
          timestamp: Math.floor(new Date(transfer.block_timestamp).getTime() / 1000),
          blockNumber: Number.parseInt(transfer.block_number),
          tokenSymbol: transfer.symbol || "UNKNOWN",
          tokenName: transfer.name || "Unknown",
          decimals: Number.parseInt(transfer.decimals || "18"),
        }))

        allTransfers.push(...transfers)
        console.log(`[v0] [Moralis] Fetched ${transfers.length} token transfers (total: ${allTransfers.length})`)

        if (!data.cursor) {
          console.log("[v0] [Moralis] No more transfer pages available")
          break
        }

        cursor = data.cursor
      }

      console.log(`[v0] [Moralis] Total token transfers fetched: ${allTransfers.length}`)
      return allTransfers
    } catch (error) {
      console.error("[v0] [Moralis] getTokenTransfers error:", error)
      return []
    }
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    console.log("[v0] [Moralis] Getting NFT balances for:", address)

    try {
      const data = await this.fetchMoralis(`/${address}/nft`, {
        chain: this.chain,
        limit: "100",
      })

      console.log(`[v0] [Moralis] Fetched ${data.result?.length || 0} NFTs`)

      if (!data.result) return []

      return data.result.map((nft: any) => ({
        contractAddress: nft.token_address,
        tokenId: nft.token_id,
        name: nft.name || nft.collection_name || "Unknown NFT",
        symbol: nft.symbol || "",
        tokenURI: nft.token_uri || "",
        imageURL: nft.normalized_metadata?.image || nft.metadata?.image || undefined,
        collectionName: nft.collection_name || nft.name || "",
      }))
    } catch (error) {
      console.error("[v0] [Moralis] getNFTBalances error:", error)
      return []
    }
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    console.log("[v0] [Moralis] Getting NFT transfers for:", address)

    try {
      const allTransfers: NFTTransfer[] = []
      let cursor: string | undefined
      const limit = 100
      const maxTransfers = 500

      console.log(`[v0] [Moralis] Fetching up to ${maxTransfers} NFT transfers with pagination...`)

      while (allTransfers.length < maxTransfers) {
        const params: Record<string, string> = {
          chain: this.chain,
          order: "DESC",
          limit: limit.toString(),
        }

        if (cursor) {
          params.cursor = cursor
        }

        const data = await this.fetchMoralis(`/${address}/nft/transfers`, params)

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Moralis] No more NFT transfers to fetch")
          break
        }

        const transfers = data.result.map((transfer: any) => ({
          hash: transfer.transaction_hash,
          from: transfer.from_address,
          to: transfer.to_address,
          contractAddress: transfer.token_address,
          tokenId: transfer.token_id,
          timestamp: Math.floor(new Date(transfer.block_timestamp).getTime() / 1000),
          blockNumber: Number.parseInt(transfer.block_number),
          tokenName: transfer.name || "Unknown",
          collectionName: transfer.collection_name || transfer.name || "",
        }))

        allTransfers.push(...transfers)
        console.log(`[v0] [Moralis] Fetched ${transfers.length} NFT transfers (total: ${allTransfers.length})`)

        if (!data.cursor) {
          console.log("[v0] [Moralis] No more NFT transfer pages available")
          break
        }

        cursor = data.cursor
      }

      console.log(`[v0] [Moralis] Total NFT transfers fetched: ${allTransfers.length}`)
      return allTransfers
    } catch (error) {
      console.error("[v0] [Moralis] getNFTTransfers error:", error)
      return []
    }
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
