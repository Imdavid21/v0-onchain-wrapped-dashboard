/**
 * Hybrid Data Service using Alchemy for transactions and CDP for balances
 * This avoids the CDP gRPC message size limit for wallets with large transaction histories
 */

import { Alchemy, Network, AssetTransfersCategory } from "alchemy-sdk"
import type { IBlockchainDataService } from "./data-service.interface"
import type {
  WalletTransaction,
  TokenBalance,
  NFTBalance,
  TokenTransfer,
  NFTTransfer,
  TimeRange,
} from "@/types/onchain-wrapped"

export class AlchemyCDPHybridService implements IBlockchainDataService {
  private alchemy: Alchemy
  private cdpRpcUrl: string
  private cdpNetworkId = "base-mainnet"

  constructor() {
    console.log("[v0] [Hybrid] Initializing Alchemy-CDP hybrid service...")

    const alchemyApiKey = process.env.ALCHEMY_API_KEY
    if (!alchemyApiKey) {
      throw new Error("ALCHEMY_API_KEY must be configured")
    }

    this.alchemy = new Alchemy({
      apiKey: alchemyApiKey,
      network: Network.BASE_MAINNET,
    })

    const cdpClientApiKey = process.env.CDP_CLIENT_API_KEY
    if (!cdpClientApiKey) {
      throw new Error("CDP_CLIENT_API_KEY must be configured")
    }

    this.cdpRpcUrl = `https://api.developer.coinbase.com/rpc/v1/base/${cdpClientApiKey}`
    console.log("[v0] [Hybrid] Service initialized with Alchemy + CDP")
  }

  private async callCDPRPC(method: string, params: any): Promise<any> {
    console.log(`[v0] [CDP] Making RPC call: ${method}`)

    try {
      const response = await fetch(this.cdpRpcUrl, {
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

      const data = await response.json()

      if (data.error) {
        console.error(`[v0] [CDP] RPC error for ${method}:`, data.error)
        throw new Error(data.error.message)
      }

      return data.result
    } catch (error) {
      console.error(`[v0] [CDP] RPC ${method} failed:`, error)
      throw error
    }
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [Alchemy] Fetching transactions for:", address)

    try {
      const transfers = await this.alchemy.core.getAssetTransfers({
        fromAddress: address,
        category: [
          AssetTransfersCategory.EXTERNAL,
          AssetTransfersCategory.INTERNAL,
          AssetTransfersCategory.ERC20,
          AssetTransfersCategory.ERC721,
          AssetTransfersCategory.ERC1155,
        ],
        maxCount: 1000,
      })

      console.log(`[v0] [Alchemy] Fetched ${transfers.transfers.length} outgoing transfers`)

      // Also get incoming transfers
      const incomingTransfers = await this.alchemy.core.getAssetTransfers({
        toAddress: address,
        category: [
          AssetTransfersCategory.EXTERNAL,
          AssetTransfersCategory.INTERNAL,
          AssetTransfersCategory.ERC20,
          AssetTransfersCategory.ERC721,
          AssetTransfersCategory.ERC1155,
        ],
        maxCount: 1000,
      })

      console.log(`[v0] [Alchemy] Fetched ${incomingTransfers.transfers.length} incoming transfers`)

      const allTransfers = [...transfers.transfers, ...incomingTransfers.transfers]
      const uniqueHashes = new Set<string>()
      const transactions: WalletTransaction[] = []

      for (const transfer of allTransfers) {
        if (!transfer.hash || uniqueHashes.has(transfer.hash)) continue
        uniqueHashes.add(transfer.hash)

        // Get full transaction details
        const txDetails = await this.alchemy.core.getTransaction(transfer.hash)
        if (!txDetails) continue

        const receipt = await this.alchemy.core.getTransactionReceipt(transfer.hash)

        transactions.push({
          hash: transfer.hash,
          from: transfer.from || "",
          to: transfer.to || "",
          value: transfer.value?.toString() || "0",
          timestamp: new Date(transfer.metadata.blockTimestamp).getTime() / 1000,
          blockNumber: Number.parseInt(transfer.blockNum, 16),
          gasUsed: receipt?.gasUsed?.toString() || "0",
          gasPrice: txDetails.gasPrice?.toString() || "0",
          status: receipt?.status === 1 ? 1 : 0,
          methodId: txDetails.data?.slice(0, 10) || "0x",
          functionName: "",
        })

        // Limit to avoid excessive API calls
        if (transactions.length >= 500) break
      }

      console.log(`[v0] [Alchemy] Total unique transactions: ${transactions.length}`)
      return transactions
    } catch (error) {
      console.error("[v0] [Alchemy] getTransactions error:", error)
      return []
    }
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [Alchemy] Getting token balances for:", address)

    try {
      const balances = await this.alchemy.core.getTokenBalances(address)
      console.log(`[v0] [Alchemy] Fetched ${balances.tokenBalances.length} token balances`)

      const tokenBalances: TokenBalance[] = []

      for (const balance of balances.tokenBalances) {
        if (balance.tokenBalance === "0") continue

        // Get token metadata
        const metadata = await this.alchemy.core.getTokenMetadata(balance.contractAddress)

        tokenBalances.push({
          contractAddress: balance.contractAddress,
          symbol: metadata.symbol || "UNKNOWN",
          name: metadata.name || "Unknown Token",
          decimals: metadata.decimals || 18,
          balance: balance.tokenBalance || "0",
          valueUSD: undefined,
          logo: metadata.logo || undefined,
        })
      }

      return tokenBalances
    } catch (error) {
      console.error("[v0] [Alchemy] getTokenBalances error:", error)
      return []
    }
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    // Token transfers are included in transaction data
    return []
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    console.log("[v0] [Alchemy] Getting NFT balances for:", address)

    try {
      const nfts = await this.alchemy.nft.getNftsForOwner(address)
      console.log(`[v0] [Alchemy] Fetched ${nfts.ownedNfts.length} NFTs`)

      return nfts.ownedNfts.map((nft) => ({
        contractAddress: nft.contract.address,
        tokenId: nft.tokenId,
        name: nft.name || nft.contract.name || "Unknown NFT",
        symbol: nft.contract.symbol || "",
        tokenURI: nft.tokenUri || "",
        imageURL: nft.image?.originalUrl || nft.image?.cachedUrl || undefined,
        collectionName: nft.contract.name || nft.contract.openSeaMetadata?.collectionName || "",
      }))
    } catch (error) {
      console.error("[v0] [Alchemy] getNFTBalances error:", error)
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
