/**
 * CoinMarketCap Price Service
 * Fetches live ETH prices with 6-hour caching
 */

const COINMARKETCAP_API_KEY = process.env.COINMARKETCAP_API_KEY || ""
const CACHE_DURATION_MS = 6 * 60 * 60 * 1000 // 6 hours
const FALLBACK_ETH_PRICE = 2500

interface PriceCache {
  price: number
  timestamp: number
}

let ethPriceCache: PriceCache | null = null

export class CoinMarketCapService {
  /**
   * Get current ETH price with 6-hour caching
   */
  static async getETHPrice(): Promise<number> {
    console.log("[v0] [CoinMarketCap] Fetching ETH price...")

    if (!COINMARKETCAP_API_KEY) {
      console.warn("[v0] [CoinMarketCap] API key not configured, using fallback price")
      return FALLBACK_ETH_PRICE
    }

    // Check cache
    if (ethPriceCache) {
      const age = Date.now() - ethPriceCache.timestamp
      if (age < CACHE_DURATION_MS) {
        console.log(
          `[v0] [CoinMarketCap] Using cached ETH price: $${ethPriceCache.price} (age: ${Math.floor(age / 1000 / 60)} minutes)`,
        )
        return ethPriceCache.price
      }
    }

    // Fetch fresh price
    try {
      const response = await fetch("https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=ETH", {
        headers: {
          "X-CMC_PRO_API_KEY": COINMARKETCAP_API_KEY,
        },
      })

      if (!response.ok) {
        console.warn(`[v0] [CoinMarketCap] API request failed: ${response.status}`)
        return ethPriceCache?.price || FALLBACK_ETH_PRICE
      }

      const data = await response.json()
      const price = data?.data?.ETH?.quote?.USD?.price

      if (typeof price === "number" && price > 0) {
        ethPriceCache = {
          price,
          timestamp: Date.now(),
        }
        console.log(`[v0] [CoinMarketCap] ✅ Fresh ETH price fetched: $${price}`)
        return price
      }

      console.warn("[v0] [CoinMarketCap] Invalid price in response")
      return ethPriceCache?.price || FALLBACK_ETH_PRICE
    } catch (error) {
      console.error("[v0] [CoinMarketCap] Error fetching ETH price:", error)
      return ethPriceCache?.price || FALLBACK_ETH_PRICE
    }
  }
}
