/**
 * Interface for blockchain data providers
 * Implement this interface for GoldRush, Moralis, Zerion, Alchemy, or custom providers
 */

import type {
  WalletTransaction,
  TokenBalance,
  NFTBalance,
  TokenTransfer,
  NFTTransfer,
  TimeRange,
} from "@/types/onchain-wrapped"
import { GoldRushDataService } from "./goldrush-service"
import { MoralisDataService } from "./moralis-service"
import { ZerionDataService } from "./zerion-service"
import { AlchemyDataService } from "./alchemy-service"

export interface IBlockchainDataService {
  /**
   * Fetch all transactions for a wallet in a given time range
   */
  getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]>

  /**
   * Fetch current token balances for a wallet
   */
  getTokenBalances(address: string): Promise<TokenBalance[]>

  /**
   * Fetch token transfer history for a wallet in a given time range
   */
  getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]>

  /**
   * Fetch current NFT balances for a wallet
   */
  getNFTBalances(address: string): Promise<NFTBalance[]>

  /**
   * Fetch NFT transfer history for a wallet in a given time range
   */
  getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]>

  /**
   * Resolve ENS name for an address (optional)
   */
  getENSName(address: string): Promise<string | null>

  /**
   * Resolve Basename for an address (optional)
   */
  getBasename(address: string): Promise<string | null>

  /**
   * Get historical token price (optional, for USD calculations)
   */
  getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null>
}

/**
 * Factory function to get the configured data service
 */
export function getDataService(): IBlockchainDataService {
  // Check for valid Alchemy key (must be at least 30 characters)
  if (process.env.ALCHEMY_API_KEY && process.env.ALCHEMY_API_KEY.length >= 30) {
    return new AlchemyDataService()
  } else if (process.env.GOLDRUSH_API_KEY && process.env.GOLDRUSH_API_KEY.length > 0) {
    return new GoldRushDataService()
  } else if (process.env.MORALIS_API_KEY && process.env.MORALIS_API_KEY.length > 0) {
    return new MoralisDataService()
  } else if (process.env.ZERION_API_KEY && process.env.ZERION_API_KEY.length > 0) {
    return new ZerionDataService()
  } else {
    return new AlchemyDataService() // Fallback to Alchemy even with invalid key
  }
}

// Example implementations would be in separate files:
// - lib/api/goldrush-service.ts
// - lib/api/moralis-service.ts
// - lib/api/zerion-service.ts
// - lib/api/alchemy-service.ts
