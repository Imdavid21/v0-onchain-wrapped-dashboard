import { type NextRequest, NextResponse } from "next/server"
import { MultiChainService } from "@/lib/api/multi-chain-service"
import type { IBlockchainDataService } from "@/lib/api/data-service.interface"
import { EnvironmentValidator } from "@/lib/api/env-validator"

const CACHE_VALIDITY_HOURS = 1 // Reduced cache validity from 24 hours to 1 hour for testing
export const maxDuration = 60 // Increase timeout to 60 seconds for all API calls

async function validateDeploymentEnvironment() {
  const validation = EnvironmentValidator.validateAll()

  if (!validation.isValid) {
    console.error("[v0] [API] Deployment environment validation failed!")
    console.error("[v0] [API] Missing variables:", validation.missing)
    console.error("[v0] [API] REQUIRED: Add ETHERSCAN_API_KEY to your deployment environment variables")
    throw new Error(`ETHERSCAN_API_KEY is required. See server logs for details.`)
  }

  const apiKey = process.env.ETHERSCAN_API_KEY?.trim()
  if (apiKey) {
    console.log("[v0] [API] ETHERSCAN_API_KEY validation:")
    console.log("[v0] [API] - Length:", apiKey.length, "characters")
    console.log("[v0] [API] - First 4 chars:", apiKey.substring(0, 4))
    console.log("[v0] [API] - Last 4 chars:", apiKey.substring(apiKey.length - 4))
    console.log("[v0] [API] - Contains whitespace:", /\s/.test(apiKey))

    if (apiKey.length < 20) {
      console.error("[v0] [API] WARNING: API key seems too short, may be invalid")
    }
  }

  return validation
}

async function getDataService(onProgress?: (progress: any) => void): Promise<IBlockchainDataService> {
  console.log("[v0] [API] Initializing MultiChain data service for all supported networks")

  try {
    const service = new MultiChainService(["ethereum", "base", "polygon", "arbitrum", "hyperevm"], onProgress)
    console.log("[v0] [API] MultiChain service initialized successfully")
    return service
  } catch (error) {
    console.error("[v0] [API] FAILED to initialize MultiChain service:", error)
    if (error instanceof Error) {
      console.error("[v0] [API] Error message:", error.message)
      console.error("[v0] [API] Error stack:", error.stack)
    }
    throw new Error(
      `Service initialization failed: ${error instanceof Error ? error.message : "Unknown error"}. Ensure ETHERSCAN_API_KEY is set in deployment environment variables.`,
    )
  }
}

function isSupabaseConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "" &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== ""
  )
}

async function getSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null
  }

  try {
    const { createClient } = await import("@/lib/supabase/server")
    return await createClient()
  } catch (error) {
    console.warn("[API] Failed to create Supabase client:", error)
    return null
  }
}

export async function GET(request: NextRequest, { params }: { params: { address: string } }) {
  try {
    console.log("[v0] [API] ========== API REQUEST START ==========")
    console.log("[v0] [API] Timestamp:", new Date().toISOString())
    console.log("[v0] [API] Request URL:", request.url)

    const envValidation = await validateDeploymentEnvironment()
    console.log("[v0] [API] Environment validation passed")
    console.log("[v0] [API] Using Etherscan V2 API for multi-chain data")
    console.log("[v0] [API] - ETHERSCAN_API_KEY present:", !!process.env.ETHERSCAN_API_KEY)
    console.log("[v0] [API] - SUPABASE_URL present:", !!process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log("[v0] [API] - SUPABASE_ANON_KEY present:", !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

    const { address } = params
    const { searchParams } = new URL(request.url)
    const forceRefresh = searchParams.get("refresh") === "true"

    if (!address) {
      console.error("[v0] [API] ERROR: No address provided")
      return NextResponse.json({ error: "Address is required" }, { status: 400 })
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      console.error("[v0] [API] ERROR: Invalid address format:", address)
      return NextResponse.json({ error: "Invalid Ethereum address" }, { status: 400 })
    }

    console.log("[v0] [API] Fetching wrapped data for address:", address)

    if (!forceRefresh) {
      const supabase = await getSupabaseClient()
      if (supabase) {
        try {
          const { data: cachedResults, error: cacheError } = await supabase
            .from("wrapped_data_cache")
            .select("*")
            .eq("address", address.toLowerCase())

          if (!cacheError && cachedResults && cachedResults.length > 0) {
            const cachedData = cachedResults[0]

            if (cachedData && cachedData.data) {
              const cacheAge = Date.now() - new Date(cachedData.updated_at).getTime()
              const cacheValidMs = CACHE_VALIDITY_HOURS * 60 * 60 * 1000

              const hasTransactions = cachedData.data?.transactions?.totalTransactions > 0

              if (cacheAge < cacheValidMs && hasTransactions) {
                console.log(
                  "[v0] [API] Returning valid cached data (age:",
                  Math.floor(cacheAge / 1000 / 60),
                  "minutes)",
                )
                return NextResponse.json(cachedData.data)
              } else if (!hasTransactions) {
                console.log("[v0] [API] Cached data is empty, fetching fresh data")
              } else {
                console.log("[v0] [API] Cached data expired, fetching fresh data")
              }
            }
          } else if (cacheError) {
            console.warn("[v0] [API] Cache query error (ignoring):", cacheError.message)
          } else {
            console.log("[v0] [API] No cached data found, fetching fresh data")
          }
        } catch (err) {
          console.warn("[v0] [API] Cache check failed, proceeding with fresh fetch:", err)
        }
      }
    } else {
      console.log("[v0] [API] Force refresh requested - fetching fresh data")
    }

    console.log("[v0] [API] ========== INITIALIZING DATA SERVICE ==========")
    console.log("[v0] [API] CDP_CLIENT_API_KEY present:", !!process.env.CDP_CLIENT_API_KEY)

    const timeRange = {
      startDate: new Date("2025-01-01T00:00:00Z"),
      endDate: new Date("2025-12-16T23:59:59Z"),
      label: "2025",
    }

    console.log("[v0] [API] Time range configured:", {
      start: timeRange.startDate.toISOString(),
      end: timeRange.endDate.toISOString(),
    })

    let dataService: IBlockchainDataService
    try {
      dataService = await getDataService()
      console.log("[v0] [API] Data service initialized successfully")
    } catch (error) {
      console.error("[v0] [API] Data service initialization failed:", error)
      return NextResponse.json(
        {
          error: "Data service initialization failed",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        { status: 500 },
      )
    }

    // Add timeout wrapper for external API calls
    const withTimeout = (promise: Promise<any>, timeoutMs: number, label: string): Promise<any> => {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs)
      })
      return Promise.race([promise, timeoutPromise])
    }

    console.log("[v0] [API] Starting sequential multi-chain data fetching with rate limiting...")
    console.log("[v0] [API] Rate limit: 5 calls/sec with 150ms delay between requests")
    const startTime = Date.now()

    let currentStep = 0
    const totalSteps = 3 // Updated to 3 steps (transactions, token balances, token transfers)
    const progressUpdates: string[] = []

    const updateProgress = (message: string) => {
      currentStep++
      progressUpdates.push(`[${currentStep}/${totalSteps}] ${message}`)
      console.log(`[v0] [API] Progress: ${message}`)
    }

    updateProgress("Fetching transactions from all chains...")
    const transactions = await withTimeout(
      dataService.getTransactions(address, timeRange),
      maxDuration * 1000, // Increased timeout to 60s
      "Multi-Chain Transactions",
    ).catch((err) => {
      console.error("[v0] [API] CRITICAL: Transactions fetch failed - returning empty array:", err.message)
      console.error("[v0] [API] Error details:", err)
      return []
    })

    console.log("[v0] [API] Transactions fetch result:", {
      count: transactions.length,
      isArray: Array.isArray(transactions),
      isEmpty: transactions.length === 0,
    })

    updateProgress("Fetching token balances from all chains...")
    const tokenBalances = await withTimeout(
      dataService.getTokenBalances(address),
      maxDuration * 1000, // Increased timeout to 60s
      "Multi-Chain Token Balances",
    ).catch((err) => {
      console.error("[v0] [API] Token balances fetch failed - returning empty array:", err.message)
      return []
    })

    const nftBalances: any[] = [] // NFT data excluded

    updateProgress("Fetching token transfers from all chains...")
    const tokenTransfers = await withTimeout(
      dataService.getTokenTransfers(address, timeRange),
      maxDuration * 1000, // Increased timeout to 60s
      "Multi-Chain Token Transfers",
    ).catch((err) => {
      console.error("[v0] [API] Token transfers fetch failed - returning empty array:", err.message)
      return []
    })

    const nftTransfers: any[] = [] // NFT data excluded

    const fetchTime = Date.now() - startTime
    console.log("[v0] [API] Multi-chain data fetching completed in", fetchTime, "ms")
    console.log("[v0] [API] Progress log:", progressUpdates.join(" → "))

    console.log(
      "[v0] [API] Aggregated data - Transactions:",
      transactions.length,
      "Tokens:",
      tokenBalances.length,
      "NFTs:",
      nftBalances.length,
      "Token Transfers:",
      tokenTransfers.length,
      "NFT Transfers:",
      nftTransfers.length,
    )

    if (transactions.length === 0) {
      console.error("[v0] [API] ========== ZERO TRANSACTIONS DETECTED ==========")
      console.error("[v0] [API] ⚠️ WARNING: No transactions found for address", address)
      console.error("[v0] [API] This could indicate:")
      console.error("[v0] [API] 1. Address has no activity on supported chains (valid but unlikely)")
      console.error("[v0] [API] 2. ETHERSCAN_API_KEY is invalid or rate limited (CHECK THIS FIRST)")
      console.error("[v0] [API] 3. API fetch silently failed due to network issues")
      console.error("[v0] [API] 4. All chains returned errors (check logs above for API errors)")
      console.error("[v0] [API] ")
      console.error("[v0] [API] DEBUGGING STEPS:")
      console.error("[v0] [API] - Verify ETHERSCAN_API_KEY is correct in deployment settings")
      console.error("[v0] [API] - Check if API key has proper permissions for Etherscan V2")
      console.error("[v0] [API] - Look for HTTP error codes (429, 403, 401) in logs above")
      console.error("[v0] [API] - Try testing the address on etherscan.io directly")
      console.error("[v0] [API] ====================================================")
    }

    if (transactions.length > 0) {
      const chainDistribution: Record<string, number> = {}
      transactions.forEach((tx) => {
        const chain = tx.chainName || "Unknown"
        chainDistribution[chain] = (chainDistribution[chain] || 0) + 1
      })
      console.log("[v0] [API] Transaction distribution by chain:", chainDistribution)
    }

    const rawData = {
      address,
      transactions,
      tokenBalances,
      nftBalances,
      tokenTransfers,
      nftTransfers,
    }

    console.log("[v0] [API] Processing multi-chain analytics...")
    const analyticsEngine = new (await import("@/lib/analytics/wrapped-analytics")).WrappedAnalytics()

    console.log("[v0] [API] Input data validation before analytics:", {
      hasTransactions: transactions.length > 0,
      transactionCount: transactions.length,
      hasTokenBalances: tokenBalances.length > 0,
      tokenBalancesCount: tokenBalances.length,
      hasTokenTransfers: tokenTransfers.length > 0,
      tokenTransfersCount: tokenTransfers.length,
    })

    const analyticsData = await analyticsEngine.computeWrapped(
      address,
      transactions,
      tokenTransfers,
      nftTransfers,
      nftBalances,
      tokenBalances,
      timeRange,
    )

    console.log("[v0] [API] Analytics computation completed - Validating response structure...")
    console.log("[v0] [API] Analytics data keys:", Object.keys(analyticsData || {}))
    console.log("[v0] [API] Has summary:", !!analyticsData?.summary)

    if (analyticsData?.summary) {
      console.log("[v0] [API] Summary keys:", Object.keys(analyticsData.summary))
      console.log("[v0] [API] Summary.chainScore:", {
        value: analyticsData.summary.chainScore,
        type: typeof analyticsData.summary.chainScore,
        isNumber: typeof analyticsData.summary.chainScore === "number",
      })
    } else {
      console.error("[v0] [API] CRITICAL ERROR: summary object is missing from analytics response!")
      console.error("[v0] [API] This means computeWrapped() returned invalid data structure")
      console.error("[v0] [API] Available top-level keys:", Object.keys(analyticsData || {}))
    }

    console.log("[v0] [API] Analytics response validation:", {
      hasSummary: !!analyticsData?.summary,
      hasChainScore: typeof analyticsData?.summary?.chainScore === "number",
      chainScore: analyticsData?.summary?.chainScore,
      txCount: analyticsData?.transactions?.totalTransactions,
    })

    if (!analyticsData?.summary || typeof analyticsData.summary.chainScore !== "number") {
      console.error("[v0] [API] CRITICAL: Analytics returned invalid data structure!")
      console.error("[v0] [API] Expected: { summary: { chainScore: number, ... }, ... }")
      console.error("[v0] [API] Received data keys:", Object.keys(analyticsData || {}))
      console.error("[v0] [API] Summary object:", analyticsData?.summary)

      return NextResponse.json(
        {
          error: "Analytics computation returned invalid data structure",
          details: "Missing summary.chainScore in analytics response",
          debug: {
            hasSummary: !!analyticsData?.summary,
            hasChainScore: typeof analyticsData?.summary?.chainScore === "number",
            receivedKeys: Object.keys(analyticsData || {}),
            summaryKeys: analyticsData?.summary ? Object.keys(analyticsData.summary) : [],
          },
        },
        { status: 500 },
      )
    }

    console.log("[v0] [API] Multi-chain analytics computed successfully")

    const supabase = await getSupabaseClient()
    if (supabase) {
      try {
        const { error: upsertError } = await supabase.from("wrapped_data_cache").upsert(
          {
            address: address.toLowerCase(),
            data: analyticsData,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "address",
          },
        )

        if (upsertError) {
          console.warn("[v0] [API] Failed to cache data:", upsertError.message)
        } else {
          console.log("[v0] [API] ✅ Successfully cached comprehensive data for", address)
        }

        const userStatsRecord = {
          address: address.toLowerCase(),
          basename: null, // Can be enhanced later with basename lookup

          // Score and Level
          chain_score: analyticsData.summary?.chainScore || 0,
          skill_level: analyticsData.summary?.skillLevel || "BEGINNER",

          // Transaction Stats
          total_transactions: analyticsData.transactions?.totalTransactions || 0,
          total_value_transferred_usd: analyticsData.transactions?.totalValueTransferredUSD || "0",
          largest_transaction_value_usd: analyticsData.transactions?.largestTransaction?.valueUSD || "0",
          largest_transaction_hash: analyticsData.transactions?.largestTransaction?.hash || null,
          first_transaction_date: analyticsData.summary?.firstTransactionDate?.toISOString() || null,
          last_transaction_date: analyticsData.summary?.lastTransactionDate?.toISOString() || null,
          most_active_hour: analyticsData.transactions?.mostActiveHour || 0,
          most_active_day_of_week: analyticsData.transactions?.mostActiveDayOfWeek || "Monday",

          // Activity Stats
          total_days_active: analyticsData.summary?.totalDaysActive || 0,
          longest_streak_days: analyticsData.summary?.longestStreakDays || 0,
          total_gas_spent_usd: analyticsData.summary?.totalGasSpentUSD || "0",
          average_gas_price_gwei: analyticsData.transactions?.averageGasPriceGwei || "0",

          // Token Stats
          unique_tokens_interacted: analyticsData.tokens?.uniqueTokensInteracted || 0,
          top_token_name: analyticsData.tokens?.topTokens?.[0]?.name || null,
          top_token_symbol: analyticsData.tokens?.topTokens?.[0]?.symbol || null,
          top_token_value_usd: analyticsData.tokens?.topTokens?.[0]?.valueUSD || "0",
          total_token_transfers: analyticsData.tokens?.totalTransfers || 0,

          // NFT Stats
          unique_nfts_owned: analyticsData.nfts?.uniqueNFTsOwned || 0,
          unique_collections_owned: analyticsData.nfts?.uniqueCollectionsOwned || 0,
          total_nft_transfers: analyticsData.nfts?.totalNFTTransfers || 0,
          most_active_collection_name: analyticsData.nfts?.mostActiveCollection?.name || null,
          most_active_collection_transfers: analyticsData.nfts?.mostActiveCollection?.transferCount || 0,

          // DeFi Stats
          unique_protocols_used: analyticsData.defi?.uniqueProtocolsUsed || 0,
          total_defi_interactions: analyticsData.defi?.totalDeFiInteractions || 0,
          top_protocol_name: analyticsData.defi?.topProtocols?.[0]?.name || null,
          top_protocol_category: analyticsData.defi?.topProtocols?.[0]?.category || null,
          top_protocol_interactions: analyticsData.defi?.topProtocols?.[0]?.interactionCount || 0,

          // Social Stats
          unique_wallets_interacted: analyticsData.social?.uniqueWalletsInteractedWith || 0,
          top_recipient_address: analyticsData.social?.topRecipients?.[0]?.address || null,
          top_recipient_count: analyticsData.social?.topRecipients?.[0]?.interactionCount || 0,

          // Full JSON for complex queries
          full_analytics_data: analyticsData,

          updated_at: new Date().toISOString(),
        }

        const { error: statsError } = await supabase.from("user_stats").upsert(userStatsRecord, {
          onConflict: "address",
          ignoreDuplicates: false,
        })

        if (statsError) {
          console.error("[v0] [API] Failed to save user stats:", statsError)
          console.error("[v0] [API] Stats error details:", {
            code: statsError.code,
            message: statsError.message,
            details: statsError.details,
            hint: statsError.hint,
          })
        } else {
          console.log("[v0] [API] ✅ Successfully saved detailed stats for", address)
          console.log("[v0] [API] Stats summary:", {
            score: userStatsRecord.chain_score,
            transactions: userStatsRecord.total_transactions,
            tokens: userStatsRecord.unique_tokens_interacted,
            nfts: userStatsRecord.unique_nfts_owned,
            protocols: userStatsRecord.unique_protocols_used,
          })
        }
      } catch (err) {
        console.error("[v0] [API] Data save failed:", err)
      }
    }

    console.log("[v0] [API] ========== API REQUEST END (SUCCESS) ==========")
    return NextResponse.json(analyticsData)
  } catch (error) {
    console.error("[v0] [API] ========== CRITICAL ERROR in wrapped API route ==========")
    console.error("[v0] [API] Error:", error)
    if (error instanceof Error) {
      console.error("[v0] [API] Error name:", error.name)
      console.error("[v0] [API] Error message:", error.message)
      console.error("[v0] [API] Error stack:", error.stack)
    }
    console.error("[v0] [API] Environment at error time:")
    console.error("[v0] [API] - ETHERSCAN_API_KEY present:", !!process.env.ETHERSCAN_API_KEY)
    console.error("[v0] [API] - ETHERSCAN_API_KEY length:", process.env.ETHERSCAN_API_KEY?.length || 0)
    console.error("[v0] [API] - NODE_ENV:", process.env.NODE_ENV)
    console.error("[v0] [API] ========== API REQUEST END (ERROR) ==========")
    return NextResponse.json(
      {
        error: "Failed to fetch wrapped data",
        details: error instanceof Error ? error.message : "Unknown error",
        hint: "Check server logs for ETHERSCAN_API_KEY configuration and API fetch errors",
      },
      { status: 500 },
    )
  }
}
