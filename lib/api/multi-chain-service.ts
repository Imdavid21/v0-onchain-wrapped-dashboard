/**
 * Multi-Chain Aggregator Service
 * Fetches and aggregates data from multiple blockchain networks using Etherscan V2 unified API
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
import { RateLimiter } from "./rate-limiter"

// Chain configuration with unified V2 API
const CHAIN_CONFIGS = {
  ethereum: {
    chainId: 1,
    name: "Ethereum",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  bsc: {
    chainId: 56,
    name: "BNB Smart Chain",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  base: {
    chainId: 8453,
    name: "Base",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  polygon: {
    chainId: 137,
    name: "Polygon",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  arbitrum: {
    chainId: 42161,
    name: "Arbitrum One",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  katana: {
    chainId: 747474,
    name: "Katana",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
  hyperevm: {
    chainId: 999,
    name: "HyperEVM",
    apiUrl: "https://api.etherscan.io/v2/api",
    useV2: true,
  },
}

type ChainKey = keyof typeof CHAIN_CONFIGS

export class MultiChainService implements IBlockchainDataService {
  private apiKey: string
  private chains: ChainKey[]
  private rateLimiter: RateLimiter
  private progressCallback?: (progress: { step: string; current: number; total: number; chain?: string }) => void

  constructor(chains?: ChainKey[], onProgress?: (progress: any) => void) {
    console.log("[v0] [MultiChain] Initializing multi-chain service with V2 API...")

    const etherscanApiKey = process.env.ETHERSCAN_API_KEY
    if (!etherscanApiKey) {
      throw new Error("ETHERSCAN_API_KEY must be configured for multi-chain service")
    }

    this.apiKey = etherscanApiKey
    this.chains = chains || ["ethereum", "base", "polygon", "arbitrum", "katana", "hyperevm"]
    this.rateLimiter = new RateLimiter(3)
    this.progressCallback = onProgress
    console.log(`[v0] [MultiChain] Service initialized for chains: ${this.chains.join(", ")}`)
  }

  private reportProgress(step: string, current: number, total: number, chain?: string) {
    if (this.progressCallback) {
      this.progressCallback({ step, current, total, chain })
    }
  }

  private async fetchFromChain(chainKey: ChainKey, params: Record<string, string>): Promise<any> {
    const config = CHAIN_CONFIGS[chainKey]

    return this.rateLimiter.execute(async () => {
      const url = new URL(config.apiUrl)

      const allParams = {
        ...params,
        apikey: this.apiKey,
        ...(config.useV2 && { chainid: config.chainId.toString() }),
      }

      Object.entries(allParams).forEach(([key, value]) => url.searchParams.append(key, value))

      console.log(`[v0] [MultiChain] [${config.name}] Fetching: ${params.module}/${params.action}`)
      console.log(`[v0] [MultiChain] [${config.name}] API URL: ${config.apiUrl}`)
      const debugUrl = url.toString().replace(this.apiKey, "API_KEY_HIDDEN")
      console.log(`[v0] [MultiChain] [${config.name}] Full request URL: ${debugUrl}`)

      try {
        const response = await fetch(url.toString(), {
          headers: { accept: "application/json" },
        })

        if (!response.ok) {
          console.error(`[v0] [MultiChain] [${config.name}] HTTP error: ${response.status}`)
          const errorText = await response.text()
          console.error(`[v0] [MultiChain] [${config.name}] Response body: ${errorText}`)
          return null
        }

        const data = await response.json()

        console.log(`[v0] [MultiChain] [${config.name}] API response status: ${data.status}`)
        console.log(`[v0] [MultiChain] [${config.name}] API response message: ${data.message}`)

        if (data.status === "0") {
          if (data.message === "No transactions found" || data.message === "No records found") {
            console.log(`[v0] [MultiChain] [${config.name}] No data found (empty result)`)
            return { result: [] }
          }
          console.warn(`[v0] [MultiChain] [${config.name}] API returned error: ${data.message}`)
          console.warn(`[v0] [MultiChain] [${config.name}] Full error response:`, JSON.stringify(data, null, 2))
          return null
        }

        const resultCount = Array.isArray(data.result) ? data.result.length : "N/A"
        console.log(`[v0] [MultiChain] [${config.name}] Successfully fetched ${resultCount} records`)

        return data
      } catch (error) {
        console.error(`[v0] [MultiChain] [${config.name}] Fetch error:`, error)
        return null
      }
    }, `${config.name} ${params.action}`)
  }

  private isWithinTimeRange(timestamp: number, timeRange: TimeRange): boolean {
    const txDate = new Date(timestamp * 1000)
    return txDate >= timeRange.startDate && txDate <= timeRange.endDate
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [MultiChain] Fetching transactions from all chains...")
    console.log(
      "[v0] [MultiChain] Date range:",
      timeRange.startDate.toISOString(),
      "to",
      timeRange.endDate.toISOString(),
    )

    const allTransactions: WalletTransaction[] = []
    const totalChains = this.chains.length

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching transactions", i + 1, totalChains, config.name)

      const data = await this.fetchFromChain(chainKey, {
        module: "account",
        action: "txlist",
        address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "10000", // Increased offset to fetch more transactions per chain
        sort: "desc",
      })

      if (!data || !data.result || !Array.isArray(data.result)) {
        console.log(`[v0] [MultiChain] [${config.name}] No transactions found`)
        continue
      }

      const transactions = data.result
        .filter((tx: any) => this.isWithinTimeRange(Number.parseInt(tx.timeStamp), timeRange))
        .map((tx: any) => ({
          hash: tx.hash,
          from: tx.from,
          to: tx.to || "",
          value: tx.value || "0",
          timestamp: Number.parseInt(tx.timeStamp),
          blockNumber: Number.parseInt(tx.blockNumber),
          gasUsed: tx.gasUsed || "0",
          gasPrice: tx.gasPrice || "0",
          maxFeePerGas: undefined,
          maxPriorityFeePerGas: undefined,
          baseFeePerGas: undefined,
          status: tx.isError === "0" ? "success" : "failed",
          methodId: tx.input?.slice(0, 10) || "0x",
          functionName: tx.functionName || "",
          valueUSD: undefined,
          chainId: config.chainId,
          chainName: config.name,
        }))

      allTransactions.push(...transactions)
      console.log(`[v0] [MultiChain] [${config.name}] Found ${transactions.length} transactions in date range`)
    }

    allTransactions.sort((a, b) => b.timestamp - a.timestamp)

    console.log(`[v0] [MultiChain] Total aggregated transactions: ${allTransactions.length}`)
    return allTransactions
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [MultiChain] Fetching token balances from all chains...")

    const allBalances: TokenBalance[] = []
    const tokenMap = new Map<string, TokenBalance>()
    const totalChains = this.chains.length

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching token balances", i + 1, totalChains, config.name)

      const data = await this.fetchFromChain(chainKey, {
        module: "account",
        action: "tokentx",
        address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "100",
        sort: "desc",
      })

      if (!data || !data.result) continue

      const balances: TokenBalance[] = []
      data.result.forEach((tx: any) => {
        const key = `${config.chainId}-${tx.contractAddress.toLowerCase()}`
        if (!tokenMap.has(key)) {
          const balance: TokenBalance = {
            contractAddress: tx.contractAddress,
            symbol: tx.tokenSymbol || "UNKNOWN",
            name: tx.tokenName || "Unknown Token",
            decimals: Number.parseInt(tx.tokenDecimal || "18"),
            balance: "0",
            valueUSD: undefined,
            logo: undefined,
            chainId: config.chainId,
            chainName: config.name,
          }
          tokenMap.set(key, balance)
          balances.push(balance)
        }
      })

      allBalances.push(...balances)
      console.log(`[v0] [MultiChain] [${config.name}] Found ${balances.length} unique tokens`)
    }

    console.log(`[v0] [MultiChain] Total aggregated token balances: ${allBalances.length}`)
    return allBalances
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    console.log("[v0] [MultiChain] Fetching token transfers from all chains...")

    const allTransfers: TokenTransfer[] = []
    const totalChains = this.chains.length

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching token transfers", i + 1, totalChains, config.name)

      const data = await this.fetchFromChain(chainKey, {
        module: "account",
        action: "tokentx",
        address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "1000",
        sort: "desc",
      })

      if (!data || !data.result) continue

      const transfers = data.result
        .filter((tx: any) => this.isWithinTimeRange(Number.parseInt(tx.timeStamp), timeRange))
        .map((transfer: any) => ({
          hash: transfer.hash,
          from: transfer.from,
          to: transfer.to,
          contractAddress: transfer.contractAddress,
          value: transfer.value || "0",
          timestamp: Number.parseInt(transfer.timeStamp),
          blockNumber: Number.parseInt(transfer.blockNumber),
          tokenSymbol: transfer.tokenSymbol || "UNKNOWN",
          tokenName: transfer.tokenName || "Unknown",
          decimals: Number.parseInt(transfer.tokenDecimal || "18"),
          valueUSD: undefined,
          chainId: config.chainId,
          chainName: config.name,
        }))

      allTransfers.push(...transfers)
      console.log(`[v0] [MultiChain] [${config.name}] Found ${transfers.length} token transfers in date range`)
    }

    allTransfers.sort((a, b) => b.timestamp - a.timestamp)

    console.log(`[v0] [MultiChain] Total aggregated token transfers: ${allTransfers.length}`)
    return allTransfers
  }

  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    console.log("[v0] [MultiChain] Skipping NFT balances (NFT data excluded)")
    return []
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    console.log("[v0] [MultiChain] Skipping NFT transfers (NFT data excluded)")
    return []
  }

  async getENSName(address: string): Promise<string | null> {
    // ENS is Ethereum-specific
    return null
  }

  async getBasename(address: string): Promise<string | null> {
    // Basename is Base-specific
    return null
  }

  async getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null> {
    return null
  }
}
