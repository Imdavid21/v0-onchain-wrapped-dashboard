/**
 * Environment Variable Validator & Fail-Safe Handler
 * Ensures all required variables are configured and provides graceful fallbacks
 */

export class EnvironmentValidator {
  private static missingVars: string[] = []

  /**
   * Validate all required environment variables
   * Returns object with status and missing variables
   */
  static validateAll(): {
    isValid: boolean
    missing: string[]
    hasEtherscan: boolean
    hasSupabase: boolean
  } {
    this.missingVars = []

    // Critical: At least one data source must be configured
    const hasEtherscan = !!process.env.ETHERSCAN_API_KEY
    const hasAlchemy = !!process.env.ALCHEMY_API_KEY
    const hasMoralis = !!process.env.MORALIS_API_KEY

    if (!hasEtherscan && !hasAlchemy && !hasMoralis) {
      this.missingVars.push("ETHERSCAN_API_KEY", "ALCHEMY_API_KEY", "MORALIS_API_KEY")
      console.error("[v0] [EnvValidator] ❌ CRITICAL: No blockchain data API keys configured!")
    }

    // Supabase is optional but recommended for caching
    const hasSupabase = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

    if (!hasSupabase) {
      console.warn("[v0] [EnvValidator] ⚠️ Supabase not configured - caching disabled")
    }

    const isValid = this.missingVars.length === 0 && (hasEtherscan || hasAlchemy || hasMoralis)

    console.log("[v0] [EnvValidator] Validation result:", {
      isValid,
      hasEtherscan,
      hasAlchemy,
      hasMoralis,
      hasSupabase,
      missingCount: this.missingVars.length,
    })

    return {
      isValid,
      missing: this.missingVars,
      hasEtherscan,
      hasSupabase,
    }
  }

  /**
   * Get primary data source API key
   * Falls back to available options
   */
  static getPrimaryDataSourceKey(): { source: string; key: string } | null {
    if (process.env.ETHERSCAN_API_KEY) {
      return { source: "etherscan", key: process.env.ETHERSCAN_API_KEY }
    }
    if (process.env.ALCHEMY_API_KEY) {
      return { source: "alchemy", key: process.env.ALCHEMY_API_KEY }
    }
    if (process.env.MORALIS_API_KEY) {
      return { source: "moralis", key: process.env.MORALIS_API_KEY }
    }
    return null
  }
}
