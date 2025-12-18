/**
 * Environment Variable Validator - SIMPLIFIED for Etherscan-only
 * Etherscan V2 API is the only required data source
 */

export class EnvironmentValidator {
  /**
   * Validate required environment variables
   * Only ETHERSCAN_API_KEY is required for data fetching
   */
  static validateAll(): {
    isValid: boolean
    missing: string[]
    hasEtherscan: boolean
    hasSupabase: boolean
  } {
    const hasEtherscan = !!process.env.ETHERSCAN_API_KEY

    if (!hasEtherscan) {
      console.error("[v0] [EnvValidator] ❌ CRITICAL: ETHERSCAN_API_KEY is required!")
      return {
        isValid: false,
        missing: ["ETHERSCAN_API_KEY"],
        hasEtherscan: false,
        hasSupabase: false,
      }
    }

    // Supabase is optional but recommended for caching
    const hasSupabase = !!(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL !== "" &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== ""
    )

    if (!hasSupabase) {
      console.warn("[v0] [EnvValidator] ⚠️ Supabase not configured - caching disabled (optional)")
    }

    console.log("[v0] [EnvValidator] Validation result:", {
      isValid: true,
      hasEtherscan: true,
      hasSupabase,
    })

    return {
      isValid: true,
      missing: [],
      hasEtherscan: true,
      hasSupabase,
    }
  }

  /**
   * Get the Etherscan API key (the only required data source)
   */
  static getEtherscanKey(): string {
    const key = process.env.ETHERSCAN_API_KEY
    if (!key) {
      throw new Error("ETHERSCAN_API_KEY must be configured in environment variables")
    }
    return key
  }
}
