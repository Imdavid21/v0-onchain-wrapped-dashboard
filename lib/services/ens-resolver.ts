/**
 * ENS Resolver Service
 * Uses Etherscan v2 API for ENS name resolution
 */

import { RateLimiter } from "@/lib/api/rate-limiter"

export class ENSResolverService {
  private apiKey: string
  private limiter: RateLimiter
  private cache: Map<string, string | null>

  constructor() {
    const etherscanApiKey = process.env.ETHERSCAN_API_KEY
    if (!etherscanApiKey) {
      throw new Error("ETHERSCAN_API_KEY must be configured for ENS resolution")
    }

    this.apiKey = etherscanApiKey
    this.limiter = new RateLimiter(3) // 3 req/sec for Etherscan
    this.cache = new Map()
  }

  /**
   * Forward ENS lookup: Convert ENS name to address
   * Example: vitalik.eth -> 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045
   */
  async resolveENSToAddress(ensName: string): Promise<string | null> {
    if (!ensName.endsWith(".eth")) {
      return null
    }

    // Check cache
    const cacheKey = `forward:${ensName.toLowerCase()}`
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey) || null
    }

    console.log(`[v0] [ENS] Resolving ${ensName} to address...`)

    return this.limiter.execute(async () => {
      try {
        const url = new URL("https://api.etherscan.io/v2/api")
        url.searchParams.append("chainid", "1") // Ethereum mainnet
        url.searchParams.append("module", "account")
        url.searchParams.append("action", "getaddressbyname")
        url.searchParams.append("name", ensName)
        url.searchParams.append("apikey", this.apiKey)

        const debugUrl = url.toString().replace(this.apiKey, "***")
        console.log(`[v0] [ENS] API call: ${debugUrl}`)

        const response = await fetch(url.toString())
        if (!response.ok) {
          console.error(`[v0] [ENS] HTTP ${response.status}`)
          return null
        }

        const data = await response.json()

        if (data.status === "1" && data.result) {
          const address = data.result
          console.log(`[v0] [ENS] ✓ Resolved ${ensName} -> ${address}`)
          this.cache.set(cacheKey, address)
          return address
        }

        console.log(`[v0] [ENS] No address found for ${ensName}`)
        this.cache.set(cacheKey, null)
        return null
      } catch (error) {
        console.error(`[v0] [ENS] Resolution failed:`, error)
        return null
      }
    }, `ENS resolve ${ensName}`)
  }

  /**
   * Reverse ENS lookup: Convert address to ENS name
   * Note: Etherscan v2 doesn't support reverse lookup directly
   * This would require querying ENS contracts or using a different service
   */
  async resolveAddressToENS(address: string): Promise<string | null> {
    // Check cache
    const cacheKey = `reverse:${address.toLowerCase()}`
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey) || null
    }

    console.log(`[v0] [ENS] Reverse lookup for ${address} not supported via Etherscan v2`)

    // Etherscan v2 API doesn't support reverse ENS lookup
    // Would need to use:
    // 1. ENS contracts directly via RPC
    // 2. A dedicated ENS resolver service
    // 3. The wagmi useEnsName hook (which is already used in the frontend)

    return null
  }
}

// Singleton instance
let ensResolverInstance: ENSResolverService | null = null

export function getENSResolver(): ENSResolverService {
  if (!ensResolverInstance) {
    ensResolverInstance = new ENSResolverService()
  }
  return ensResolverInstance
}
