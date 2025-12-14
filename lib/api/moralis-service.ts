/**
 * Moralis Data Service Implementation
 * Alternative provider for Base chain data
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

const BASE_CHAIN_ID = "0x2105" // Base Mainnet (hex)
const MORALIS_API_BASE = "https://deep-index.moralis.io/api/v2.2"

export class MoralisDataService implements IBlockchainDataService {
  private apiKey: string

  constructor() {
    const apiKey = process.env.MORALIS_API_KEY
    if (!apiKey) {
      throw new Error("MORALIS_API_KEY is required")
    }
    this.apiKey = apiKey
  }

  private async fetchAPI(endpoint: string) {
    const url = `${MORALIS_API_BASE}${endpoint}`
    const response = await fetch(url, {
      headers: {
        "X-API-Key": this.apiKey,
      },
    })

    if (!response.ok) {
      throw new Error(`Moralis API error: ${response.statusText}`)
    }

    return response.json()
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    // GET /{address}
    const endpoint = `/${address}?chain=${BASE_CHAIN_ID}`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    // GET /{address}/erc20
    const endpoint = `/${address}/erc20?chain=${BASE_CHAIN_ID}`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    // GET /{address}/erc20/transfers
    const endpoint = `/${address}/erc20/transfers?chain=${BASE_CHAIN_ID}`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    // GET /{address}/nft
    const endpoint = `/${address}/nft?chain=${BASE_CHAIN_ID}`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    // GET /{address}/nft/transfers
    const endpoint = `/${address}/nft/transfers?chain=${BASE_CHAIN_ID}`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getENSName(address: string): Promise<string | null> {
    // Moralis may support ENS resolution
    return null
  }

  async getBasename(address: string): Promise<string | null> {
    return null
  }

  async getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null> {
    return null
  }
}
