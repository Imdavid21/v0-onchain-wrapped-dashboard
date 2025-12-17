/**
 * Etherscan Data Service for Ethereum Mainnet
 * Uses Etherscan V2 API for wallet history, tokens, and NFTs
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

export class EtherscanService implements IBlockchainDataService {
  private apiKey: string
  private baseUrl = "https://api.etherscan.io/v2/api"
  private chainId = "1" // Ethereum Mainnet

  constructor() {
    console.log("[v0] [Etherscan] Initializing Etherscan service...")

    const etherscanApiKey = process.env.ETHERSCAN_API_KEY
    if (!etherscanApiKey) {
      throw new Error("ETHERSCAN_API_KEY must be configured")
    }

    this.apiKey = etherscanApiKey
    console.log("[v0] [Etherscan] Service initialized for Ethereum Mainnet (chain ID: 1)")
  }

  private async fetchEtherscan(params: Record<string, string>): Promise<any> {
    const url = new URL(this.baseUrl)

    const allParams = {
      ...params,
      chainid: this.chainId,
      apikey: this.apiKey,
    }

    Object.entries(allParams).forEach(([key, value]) => url.searchParams.append(key, value))

    console.log(`[v0] [Etherscan] Fetching: ${params.module}/${params.action}`)

    const response = await fetch(url.toString(), {
      headers: {
        accept: "application/json",
      },
    })

    if (!response.ok) {
      const error = await response.text()
      console.error(`[v0] [Etherscan] API error:`, error)
      throw new Error(`Etherscan API error: ${response.status} ${error}`)
    }

    const data = await response.json()

    if (data.status === "0" && data.message !== "No transactions found" && data.message !== "NOTOK") {
      console.error(`[v0] [Etherscan] API returned error:`, data.message, data.result)
      throw new Error(`Etherscan API error: ${data.message}`)
    }

    if (data.message === "NOTOK" && data.result) {
      console.error(`[v0] [Etherscan] API returned NOTOK:`, data.result)
      throw new Error(`Etherscan API error: ${data.result}`)
    }

    return data
  }

  private isWithinTimeRange(timestamp: number, timeRange: TimeRange): boolean {
    const txDate = new Date(timestamp * 1000)
    return txDate >= timeRange.startDate && txDate <= timeRange.endDate
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [Etherscan] Fetching transactions for:", address)
    console.log(
      "[v0] [Etherscan] Date range:",
      timeRange.startDate.toISOString(),
      "to",
      timeRange.endDate.toISOString(),
    )

    try {
      const allTransactions: WalletTransaction[] = []
      const pageSize = 10000 // Etherscan max per request

      console.log(`[v0] [Etherscan] Fetching all transactions with pagination...`)

      let page = 1
      while (true) {
        const data = await this.fetchEtherscan({
          module: "account",
          action: "txlist",
          address,
          startblock: "0",
          endblock: "99999999",
          page: page.toString(),
          offset: pageSize.toString(),
          sort: "desc",
        })

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Etherscan] No more transactions to fetch")
          break
        }

        const transactions = data.result
          .map((tx: any) => {
            const timestamp = Number.parseInt(tx.timeStamp)

            if (!this.isWithinTimeRange(timestamp, timeRange)) {
              return null
            }

            const gasUsed = tx.gasUsed || "0"
            const gasPrice = tx.gasPrice || "0"

            // Debug log for first few transactions
            if (allTransactions.length < 5) {
              console.log(`[v0] [Etherscan] Tx gas data:`, {
                hash: tx.hash?.slice(0, 10),
                gasUsed,
                gasPrice,
              })
            }

            return {
              hash: tx.hash,
              from: tx.from,
              to: tx.to || "",
              value: tx.value || "0",
              timestamp,
              blockNumber: Number.parseInt(tx.blockNumber),
              gasUsed,
              gasPrice,
              maxFeePerGas: undefined, // Not available in Etherscan response
              maxPriorityFeePerGas: undefined,
              baseFeePerGas: undefined,
              status: tx.isError === "0" ? "success" : "failed",
              methodId: tx.input?.slice(0, 10) || "0x",
              functionName: tx.functionName || "",
              valueUSD: undefined, // Etherscan doesn't provide USD values directly
            }
          })
          .filter((tx: any) => tx !== null)

        allTransactions.push(...transactions)
        console.log(
          `[v0] [Etherscan] Fetched ${transactions.length} transactions in range (total: ${allTransactions.length})`,
        )

        if (data.result.length < pageSize) {
          console.log("[v0] [Etherscan] No more transaction pages available")
          break
        }

        if (data.result.length > 0) {
          const lastTxTimestamp = Number.parseInt(data.result[data.result.length - 1].timeStamp)
          if (lastTxTimestamp < timeRange.startDate.getTime() / 1000) {
            console.log("[v0] [Etherscan] Reached transactions before date range, stopping pagination")
            break
          }
        }

        page++
      }

      console.log(`[v0] [Etherscan] Total transactions fetched in range: ${allTransactions.length}`)
      return allTransactions
    } catch (error) {
      console.error("[v0] [Etherscan] getTransactions error:", error)
      return []
    }
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [Etherscan] Getting token balances for:", address)

    try {
      const data = await this.fetchEtherscan({
        module: "account",
        action: "tokentx",
        address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "100",
        sort: "desc",
      })

      console.log(`[v0] [Etherscan] Fetched ${data.result?.length || 0} token transactions`)

      if (!data.result || !Array.isArray(data.result)) return []

      // Extract unique tokens from transactions
      const tokenMap = new Map<string, TokenBalance>()

      data.result.forEach((tx: any) => {
        const contractAddress = tx.contractAddress.toLowerCase()
        if (!tokenMap.has(contractAddress)) {
          tokenMap.set(contractAddress, {
            contractAddress: tx.contractAddress,
            symbol: tx.tokenSymbol || "UNKNOWN",
            name: tx.tokenName || "Unknown Token",
            decimals: Number.parseInt(tx.tokenDecimal || "18"),
            balance: "0", // Etherscan doesn't provide current balance in tokentx
            valueUSD: undefined,
            logo: undefined,
          })
        }
      })

      return Array.from(tokenMap.values())
    } catch (error) {
      console.error("[v0] [Etherscan] getTokenBalances error:", error)
      return []
    }
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    console.log("[v0] [Etherscan] Getting token transfers for:", address)

    try {
      const allTransfers: TokenTransfer[] = []
      const maxTransfers = 1000
      const pageSize = 100

      console.log(`[v0] [Etherscan] Fetching up to ${maxTransfers} token transfers with pagination...`)

      let page = 1
      while (allTransfers.length < maxTransfers) {
        const data = await this.fetchEtherscan({
          module: "account",
          action: "tokentx",
          address,
          startblock: "0",
          endblock: "99999999",
          page: page.toString(),
          offset: pageSize.toString(),
          sort: "desc",
        })

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Etherscan] No more token transfers to fetch")
          break
        }

        const transfers = data.result
          .map((transfer: any) => {
            const timestamp = Number.parseInt(transfer.timeStamp)

            if (!this.isWithinTimeRange(timestamp, timeRange)) {
              return null
            }

            return {
              hash: transfer.hash,
              from: transfer.from,
              to: transfer.to,
              contractAddress: transfer.contractAddress,
              value: transfer.value || "0",
              timestamp,
              blockNumber: Number.parseInt(transfer.blockNumber),
              tokenSymbol: transfer.tokenSymbol || "UNKNOWN",
              tokenName: transfer.tokenName || "Unknown",
              decimals: Number.parseInt(transfer.tokenDecimal || "18"),
              valueUSD: undefined,
            }
          })
          .filter((t: any) => t !== null)

        allTransfers.push(...transfers)
        console.log(
          `[v0] [Etherscan] Fetched ${transfers.length} token transfers in range (total: ${allTransfers.length})`,
        )

        if (data.result.length < pageSize) {
          console.log("[v0] [Etherscan] No more transfer pages available")
          break
        }

        if (data.result.length > 0) {
          const lastTimestamp = Number.parseInt(data.result[data.result.length - 1].timeStamp)
          if (lastTimestamp < timeRange.startDate.getTime() / 1000) {
            console.log("[v0] [Etherscan] Reached transfers before date range, stopping")
            break
          }
        }

        page++
      }

      console.log(`[v0] [Etherscan] Total token transfers fetched in range: ${allTransfers.length}`)
      return allTransfers
    } catch (error) {
      console.error("[v0] [Etherscan] getTokenTransfers error:", error)
      return []
    }
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    console.log("[v0] [Etherscan] Getting NFT balances for:", address)

    try {
      const data = await this.fetchEtherscan({
        module: "account",
        action: "tokennfttx",
        address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "100",
        sort: "desc",
      })

      console.log(`[v0] [Etherscan] Fetched ${data.result?.length || 0} NFT transactions`)

      if (!data.result) return []

      // Extract unique NFTs from transactions
      const nftMap = new Map<string, NFTBalance>()

      data.result.forEach((nft: any) => {
        const key = `${nft.contractAddress}-${nft.tokenID}`
        if (!nftMap.has(key)) {
          nftMap.set(key, {
            contractAddress: nft.contractAddress,
            tokenId: nft.tokenID,
            name: nft.tokenName || "Unknown NFT",
            symbol: nft.tokenSymbol || "",
            tokenURI: "",
            imageURL: undefined,
            collectionName: nft.tokenName || "",
          })
        }
      })

      return Array.from(nftMap.values())
    } catch (error) {
      console.error("[v0] [Etherscan] getNFTBalances error:", error)
      return []
    }
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    console.log("[v0] [Etherscan] Getting NFT transfers for:", address)

    try {
      const allTransfers: NFTTransfer[] = []
      const maxTransfers = 500
      const pageSize = 100

      console.log(`[v0] [Etherscan] Fetching up to ${maxTransfers} NFT transfers with pagination...`)

      let page = 1
      while (allTransfers.length < maxTransfers) {
        const data = await this.fetchEtherscan({
          module: "account",
          action: "tokennfttx",
          address,
          startblock: "0",
          endblock: "99999999",
          page: page.toString(),
          offset: pageSize.toString(),
          sort: "desc",
        })

        if (!data.result || data.result.length === 0) {
          console.log("[v0] [Etherscan] No more NFT transfers to fetch")
          break
        }

        const transfers = data.result
          .map((transfer: any) => {
            const timestamp = Number.parseInt(transfer.timeStamp)

            if (!this.isWithinTimeRange(timestamp, timeRange)) {
              return null
            }

            return {
              hash: transfer.hash,
              from: transfer.from,
              to: transfer.to,
              contractAddress: transfer.contractAddress,
              tokenId: transfer.tokenID,
              timestamp,
              blockNumber: Number.parseInt(transfer.blockNumber),
              tokenName: transfer.tokenName || "Unknown",
              collectionName: transfer.tokenName || "",
            }
          })
          .filter((t: any) => t !== null)

        allTransfers.push(...transfers)
        console.log(
          `[v0] [Etherscan] Fetched ${transfers.length} NFT transfers in range (total: ${allTransfers.length})`,
        )

        if (data.result.length < pageSize) {
          console.log("[v0] [Etherscan] No more NFT transfer pages available")
          break
        }

        if (data.result.length > 0) {
          const lastTimestamp = Number.parseInt(data.result[data.result.length - 1].timeStamp)
          if (lastTimestamp < timeRange.startDate.getTime() / 1000) {
            console.log("[v0] [Etherscan] Reached NFT transfers before date range, stopping")
            break
          }
        }

        page++
      }

      console.log(`[v0] [Etherscan] Total NFT transfers fetched in range: ${allTransfers.length}`)
      return allTransfers
    } catch (error) {
      console.error("[v0] [Etherscan] getNFTTransfers error:", error)
      return []
    }
  }

  async getENSName(address: string): Promise<string | null> {
    // ENS is on Ethereum, so this could be implemented
    return null
  }

  async getBasename(address: string): Promise<string | null> {
    // Basename is on Base, not applicable for Ethereum
    return null
  }

  async getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null> {
    return null
  }
}
