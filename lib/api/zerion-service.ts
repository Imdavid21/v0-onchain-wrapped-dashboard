/**
 * Zerion Data Service Implementation
 * Alternative provider with portfolio and PnL features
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

const ZERION_API_BASE = "https://api.zerion.io/v1"

export class ZerionDataService implements IBlockchainDataService {
  private apiKey: string

  constructor() {
    const apiKey = process.env.ZERION_API_KEY
    if (!apiKey) {
      throw new Error("ZERION_API_KEY is required")
    }
    this.apiKey = apiKey
  }

  private async fetchAPI(endpoint: string) {
    const url = `${ZERION_API_BASE}${endpoint}`
    const response = await fetch(url, {
      headers: {
        Authorization: `Basic ${this.apiKey}`,
      },
    })

    if (!response.ok) {
      throw new Error(`Zerion API error: ${response.statusText}`)
    }

    return response.json()
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    // GET /wallets/{address}/transactions
    const endpoint = `/wallets/${address}/transactions?currency=usd`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    // GET /wallets/{address}/portfolio
    const endpoint = `/wallets/${address}/portfolio?currency=usd`
    const data = await this.fetchAPI(endpoint)

    // TODO: Implement transformation logic
    return []
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    // Derive from transactions
    return []
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    // Zerion portfolio includes NFTs
    return []
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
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
