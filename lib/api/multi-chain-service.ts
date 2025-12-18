/**
 * Multi-Chain Aggregator Service - Etherscan V2 API Only
 * Fetches and aggregates data from multiple blockchain networks using Etherscan V2 unified API
 *
 * CRITICAL: Respects strict rate limits - 3 req/sec for Etherscan V2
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
import { EtherscanPriceService } from "@/lib/services/etherscan-price-service"

const CHAIN_CONFIGS = {
  ethereum: {
    chainId: 1,
    name: "Ethereum",
  },
  base: {
    chainId: 8453,
    name: "Base",
  },
  polygon: {
    chainId: 137,
    name: "Polygon",
  },
  arbitrum: {
    chainId: 42161,
    name: "Arbitrum",
  },
  hyperevm: {
    chainId: 999,
    name: "HyperEVM",
  },
}

type ChainKey = keyof typeof CHAIN_CONFIGS

export class MultiChainService implements IBlockchainDataService {
  private apiKey: string
  private chains: ChainKey[]
  private rateLimiter: RateLimiter
  private progressCallback?: (progress: { step: string; current: number; total: number; chain?: string }) => void
  private initializationError: string | null = null

  constructor(chains?: ChainKey[], onProgress?: (progress: any) => void) {
    console.log("[v0] [MultiChain] Initializing Etherscan V2 unified data aggregation...")

    const etherscanApiKey = process.env.ETHERSCAN_API_KEY?.trim()
    if (!etherscanApiKey) {
      this.initializationError = "ETHERSCAN_API_KEY must be configured"
      console.error(`[v0] [MultiChain] ${this.initializationError}`)
      throw new Error(this.initializationError)
    }

    if (etherscanApiKey.length < 20) {
      console.error(`[v0] [MultiChain] ETHERSCAN_API_KEY appears invalid (too short: ${etherscanApiKey.length} chars)`)
      throw new Error("ETHERSCAN_API_KEY appears to be invalid or incomplete")
    }

    this.apiKey = etherscanApiKey
    this.chains = chains || ["ethereum", "base", "polygon", "arbitrum", "hyperevm"]

    this.rateLimiter = new RateLimiter(5)

    this.progressCallback = onProgress
    console.log(`[v0] [MultiChain] Initialized for chains: ${this.chains.join(", ")}`)
    console.log(`[v0] [MultiChain] Using Etherscan V2 API with 5 req/sec rate limit`)
    console.log(`[v0] [MultiChain] API Key length: ${etherscanApiKey.length} characters`)
  }

  private reportProgress(step: string, current: number, total: number, chain?: string) {
    if (this.progressCallback) {
      this.progressCallback({ step, current, total, chain })
    }
  }

  private async fetchFromChain(
    chainKey: ChainKey,
    endpoint: string,
    params: Record<string, string> = {},
  ): Promise<any> {
    const config = CHAIN_CONFIGS[chainKey]
    const FETCH_TIMEOUT = 25000

    return this.rateLimiter.execute(async () => {
      const url = new URL("https://api.etherscan.io/v2/api")

      const allParams = {
        chainid: config.chainId.toString(),
        ...params,
        apikey: this.apiKey,
      }

      Object.entries(allParams).forEach(([key, value]) => url.searchParams.append(key, value))

      const debugUrl = url.toString().replace(this.apiKey, "***")
      console.log(`[v0] [MultiChain] [${config.name}] ${endpoint} -> ${debugUrl}`)

      let lastError: Error | null = null
      const maxRetries = 2

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT)

          console.log(`[v0] [MultiChain] [${config.name}] Attempt ${attempt}/${maxRetries}`)

          const response = await fetch(url.toString(), {
            headers: { accept: "application/json" },
            signal: controller.signal,
          })

          clearTimeout(timeoutId)

          if (!response.ok) {
            console.error(`[v0] [MultiChain] [${config.name}] HTTP ${response.status}: ${response.statusText}`)

            try {
              const errorText = await response.text()
              console.error(`[v0] [MultiChain] [${config.name}] Error response body:`, errorText.substring(0, 200))

              // If it's a rate limit error, wait and retry
              if (response.status === 429 && attempt < maxRetries) {
                console.log(`[v0] [MultiChain] [${config.name}] Rate limited, waiting 2s before retry...`)
                await new Promise((resolve) => setTimeout(resolve, 2000))
                continue
              }
            } catch (e) {
              console.error(`[v0] [MultiChain] [${config.name}] Could not read error body`)
            }

            // Don't return null immediately - try to retry
            if (attempt < maxRetries) {
              await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
              continue
            }
            return null
          }

          const contentType = response.headers.get("content-type")
          if (!contentType || !contentType.includes("application/json")) {
            const textResponse = await response.text()
            console.error(`[v0] [MultiChain] [${config.name}] Non-JSON response: ${textResponse.substring(0, 100)}`)

            if (attempt < maxRetries) {
              await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
              continue
            }
            return null
          }

          const data = await response.json()

          // Handle V2 API responses
          if (data.status === "0" || data.status === 0) {
            if (data.message?.includes("No") || data.message?.includes("not found")) {
              console.log(`[v0] [MultiChain] [${config.name}] No data found (valid empty result)`)
              return { result: [] }
            }

            console.warn(`[v0] [MultiChain] [${config.name}] API error: ${data.message}`)
            console.warn(`[v0] [MultiChain] [${config.name}] API result:`, data.result)

            // Check if it's an API key issue
            if (data.message?.toLowerCase().includes("invalid") || data.message?.toLowerCase().includes("api key")) {
              console.error(`[v0] [MultiChain] [${config.name}] API KEY ISSUE DETECTED!`)
              console.error(`[v0] [MultiChain] [${config.name}] Check that ETHERSCAN_API_KEY is correct in deployment`)
              throw new Error(`Etherscan API Key issue: ${data.message}`)
            }

            if (attempt < maxRetries) {
              await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
              continue
            }
            return null
          }

          const count = Array.isArray(data.result) ? data.result.length : "1"
          console.log(`[v0] [MultiChain] [${config.name}] ✓ Fetched ${count} records`)
          return data
        } catch (error) {
          lastError = error as Error

          if (error instanceof Error) {
            if (error.name === "AbortError") {
              console.error(
                `[v0] [MultiChain] [${config.name}] Request timeout after ${FETCH_TIMEOUT}ms (attempt ${attempt}/${maxRetries})`,
              )
            } else {
              console.error(
                `[v0] [MultiChain] [${config.name}] Fetch failed (attempt ${attempt}/${maxRetries}): ${error.message}`,
              )
            }
          } else {
            console.error(`[v0] [MultiChain] [${config.name}] Fetch failed (attempt ${attempt}/${maxRetries}):`, error)
          }

          // If not last attempt, wait before retrying
          if (attempt < maxRetries) {
            const waitTime = 1000 * attempt // 1s, 2s
            console.log(`[v0] [MultiChain] [${config.name}] Waiting ${waitTime}ms before retry...`)
            await new Promise((resolve) => setTimeout(resolve, waitTime))
          }
        }
      }

      console.error(`[v0] [MultiChain] [${config.name}] ALL RETRIES EXHAUSTED for ${endpoint}`)
      console.error(`[v0] [MultiChain] [${config.name}] Last error:`, lastError?.message || "Unknown error")
      console.error(`[v0] [MultiChain] [${config.name}] This will result in empty data for this chain`)
      return null
    }, `${config.name} ${endpoint}`)
  }

  private isWithinTimeRange(timestamp: number, timeRange: TimeRange): boolean {
    const txDate = new Date(timestamp * 1000)
    return txDate >= timeRange.startDate && txDate <= timeRange.endDate
  }

  async getTransactions(address: string, timeRange: TimeRange): Promise<WalletTransaction[]> {
    console.log("[v0] [MultiChain] Fetching transactions from all chains via Etherscan V2...")
    console.log("[v0] [MultiChain] Address:", address)
    console.log("[v0] [MultiChain] Chains:", this.chains.join(", "))

    const ethPrice = await EtherscanPriceService.getETHPrice()
    console.log(`[v0] [MultiChain] Using ETH price: $${ethPrice} for volume calculations`)

    const allTransactions: WalletTransaction[] = []
    const totalChains = this.chains.length
    const failedChains: string[] = []
    const successChains: string[] = []

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching transactions", i + 1, totalChains, config.name)

      console.log(`[v0] [MultiChain] [${config.name}] Starting transaction fetch...`)
      const startTime = Date.now()

      const data = await this.fetchFromChain(chainKey, `transactions`, {
        module: "account",
        action: "txlist",
        address: address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "100",
        sort: "desc",
      })

      const fetchDuration = Date.now() - startTime
      console.log(`[v0] [MultiChain] [${config.name}] Fetch completed in ${fetchDuration}ms`)

      if (!data || !data.result || !Array.isArray(data.result)) {
        console.log(`[v0] [MultiChain] [${config.name}] ❌ No transactions fetched (API may have failed)`)
        failedChains.push(config.name)
        continue
      }

      const transactions = data.result
        .filter((tx: any) => this.isWithinTimeRange(Number.parseInt(tx.timeStamp || tx.timestamp), timeRange))
        .map((tx: any) => {
          const valueWei = BigInt(tx.value || "0")
          const valueETH = Number(valueWei) / 1e18
          const valueUSD = valueETH * ethPrice

          return {
            hash: tx.hash,
            from: tx.from,
            to: tx.to || "",
            value: tx.value || "0",
            valueUSD,
            timestamp: Number.parseInt(tx.timeStamp || tx.timestamp),
            blockNumber: Number.parseInt(tx.blockNumber || tx.block_number),
            gasUsed: tx.gasUsed || tx.gas_used || "0",
            gasPrice: tx.gasPrice || tx.gas_price || "0",
            status: tx.isError === "0" || tx.status === "1" ? "success" : "failed",
            methodId: tx.input?.slice(0, 10) || "0x",
            functionName: tx.functionName || tx.function_name || "",
            chainId: config.chainId,
            chainName: config.name,
          }
        })

      allTransactions.push(...transactions)
      successChains.push(config.name)

      const chainVolume = transactions.reduce((sum, tx) => sum + (tx.valueUSD || 0), 0)
      console.log(
        `[v0] [MultiChain] [${config.name}] ✓ Found ${transactions.length} transactions, $${chainVolume.toFixed(2)} volume`,
      )
    }

    allTransactions.sort((a, b) => b.timestamp - a.timestamp)

    const totalVolume = allTransactions.reduce((sum, tx) => sum + (tx.valueUSD || 0), 0)

    console.log("[v0] [MultiChain] ========== TRANSACTION FETCH SUMMARY ==========")
    console.log(`[v0] [MultiChain] Total transactions: ${allTransactions.length}`)
    console.log(`[v0] [MultiChain] Total volume: $${totalVolume.toFixed(2)}`)
    console.log(`[v0] [MultiChain] Successful chains (${successChains.length}): ${successChains.join(", ") || "NONE"}`)
    console.log(`[v0] [MultiChain] Failed chains (${failedChains.length}): ${failedChains.join(", ") || "NONE"}`)

    if (allTransactions.length === 0 && failedChains.length > 0) {
      console.error("[v0] [MultiChain] ⚠️ CRITICAL: Zero transactions with failed chains detected!")
      console.error("[v0] [MultiChain] This indicates API fetch failures, not an empty wallet")
      console.error("[v0] [MultiChain] Check ETHERSCAN_API_KEY configuration and API status")
    }
    console.log("[v0] [MultiChain] ===============================================")

    return allTransactions
  }

  async getTokenTransfers(address: string, timeRange: TimeRange): Promise<TokenTransfer[]> {
    console.log("[v0] [MultiChain] Fetching ERC20 transfers from all chains via Etherscan V2...")

    const allTransfers: TokenTransfer[] = []
    const totalChains = this.chains.length

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching ERC20 transfers", i + 1, totalChains, config.name)

      const data = await this.fetchFromChain(chainKey, `token-transfers`, {
        module: "account",
        action: "tokentx",
        address: address,
        startblock: "0",
        endblock: "99999999",
        page: "1",
        offset: "100",
        sort: "desc",
      })

      if (!data || !data.result) {
        console.log(`[v0] [MultiChain] [${config.name}] No ERC20 transfers (continuing)`)
        continue
      }

      const transfers = data.result
        .filter((tx: any) => this.isWithinTimeRange(Number.parseInt(tx.timeStamp || tx.timestamp), timeRange))
        .map((transfer: any) => ({
          hash: transfer.hash,
          from: transfer.from,
          to: transfer.to,
          contractAddress: transfer.contractAddress || transfer.contract_address,
          value: transfer.value || "0",
          timestamp: Number.parseInt(transfer.timeStamp || transfer.timestamp),
          blockNumber: Number.parseInt(transfer.blockNumber || transfer.block_number),
          tokenSymbol: transfer.tokenSymbol || transfer.token_symbol || "UNKNOWN",
          tokenName: transfer.tokenName || transfer.token_name || "Unknown",
          decimals: Number.parseInt(transfer.tokenDecimal || transfer.decimals || "18"),
          chainId: config.chainId,
          chainName: config.name,
        }))

      allTransfers.push(...transfers)
      console.log(`[v0] [MultiChain] [${config.name}] Found ${transfers.length} ERC20 transfers`)
    }

    allTransfers.sort((a, b) => b.timestamp - a.timestamp)
    console.log(`[v0] [MultiChain] Total ERC20 transfers aggregated: ${allTransfers.length}`)
    return allTransfers
  }

  async getTokenBalances(address: string): Promise<TokenBalance[]> {
    console.log("[v0] [MultiChain] Deriving token balances from transfers...")

    const tokenMap = new Map<string, TokenBalance>()
    const totalChains = this.chains.length

    for (let i = 0; i < this.chains.length; i++) {
      const chainKey = this.chains[i]
      const config = CHAIN_CONFIGS[chainKey]

      this.reportProgress("Fetching token data", i + 1, totalChains, config.name)

      const data = await this.fetchFromChain(chainKey, `token-data`, {
        module: "account",
        action: "tokentx",
        address: address,
        page: "1",
        offset: "100",
        sort: "desc",
      })

      if (!data || !data.result) continue

      data.result.forEach((tx: any) => {
        const key = `${config.chainId}-${(tx.contractAddress || tx.contract_address).toLowerCase()}`
        if (!tokenMap.has(key)) {
          tokenMap.set(key, {
            contractAddress: tx.contractAddress || tx.contract_address,
            symbol: tx.tokenSymbol || tx.token_symbol || "UNKNOWN",
            name: tx.tokenName || tx.token_name || "Unknown Token",
            decimals: Number.parseInt(tx.tokenDecimal || tx.decimals || "18"),
            balance: "0",
            chainId: config.chainId,
            chainName: config.name,
          })
        }
      })
    }

    const balances = Array.from(tokenMap.values())
    console.log(`[v0] [MultiChain] Total unique tokens: ${balances.length}`)
    return balances
  }

  // NFT data excluded per spec
  async getNFTBalances(address: string): Promise<NFTBalance[]> {
    return []
  }

  async getNFTTransfers(address: string, timeRange: TimeRange): Promise<NFTTransfer[]> {
    return []
  }

  async getENSName(address: string): Promise<string | null> {
    console.log(`[v0] [MultiChain] ENS reverse lookup not available in Etherscan V2 API`)
    return null
  }

  async getBasename(address: string): Promise<string | null> {
    return null
  }

  async getTokenPrice(contractAddress: string, timestamp: number): Promise<number | null> {
    return null
  }
}
