import { type NextRequest, NextResponse } from "next/server"
import { MultiChainService } from "@/lib/api/multi-chain-service"
import type { IBlockchainDataService } from "@/lib/api/data-service.interface"
import type { WalletTransaction } from "@/types/onchain-wrapped"

const CACHE_VALIDITY_HOURS = 24

async function getDataService(onProgress?: (progress: any) => void): Promise<IBlockchainDataService> {
  console.log("[v0] [API] Initializing MultiChain data service for all supported networks")

  const etherscanKey = process.env.ETHERSCAN_API_KEY

  if (!etherscanKey || etherscanKey.trim() === "" || etherscanKey === "undefined") {
    console.error("[v0] [API] CRITICAL: ETHERSCAN_API_KEY is not configured!")
    console.error("[v0] [API] Current value:", etherscanKey ? `"${etherscanKey.substring(0, 5)}..."` : "undefined")
    console.error(
      "[v0] [API] All env vars:",
      Object.keys(process.env)
        .filter((k) => k.includes("API"))
        .join(", "),
    )
    throw new Error(
      "ETHERSCAN_API_KEY environment variable is required but not configured in your Vercel project. " +
        "Please add it to your Vercel project environment variables at: " +
        "https://vercel.com/[your-project]/settings/environment-variables",
    )
  }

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
    throw error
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
    console.log("[v0] [API] Environment check:")
    console.log("[v0] [API] - NODE_ENV:", process.env.NODE_ENV)
    console.log("[v0] [API] - VERCEL_ENV:", process.env.VERCEL_ENV)
    console.log("[v0] [API] - ETHERSCAN_API_KEY present:", !!process.env.ETHERSCAN_API_KEY)
    console.log("[v0] [API] - ETHERSCAN_API_KEY length:", process.env.ETHERSCAN_API_KEY?.length || 0)
    console.log("[v0] [API] - SUPABASE_URL present:", !!process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log("[v0] [API] - SUPABASE_ANON_KEY present:", !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    console.log("[v0] [API] - CDP_CLIENT_API_KEY present:", !!process.env.CDP_CLIENT_API_KEY)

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
          error: "Configuration Error: Missing API Key",
          details: error instanceof Error ? error.message : "Unknown error",
          instructions: [
            "1. Go to https://vercel.com/[your-project]/settings/environment-variables",
            "2. Add ETHERSCAN_API_KEY with your API key from https://etherscan.io/apis",
            "3. (Optional) Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for caching",
            "4. Redeploy your application",
          ],
          vercelDocs: "https://vercel.com/docs/projects/environment-variables",
          requiredVars: {
            ETHERSCAN_API_KEY: !!process.env.ETHERSCAN_API_KEY,
            NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
            NEXT_PUBLIC_SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          },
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
    console.log("[v0] [API] Rate limit: 3 calls/sec with 350ms delay between requests")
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
      120000, // Increased timeout to 120s for slower rate limiting
      "Multi-Chain Transactions",
    ).catch((err) => {
      console.error("[v0] [API] Transactions fetch failed:", err.message)
      return []
    })

    updateProgress("Fetching token balances from all chains...")
    const tokenBalances = await withTimeout(
      dataService.getTokenBalances(address),
      90000, // Increased timeout to 90s
      "Multi-Chain Token Balances",
    ).catch((err) => {
      console.error("[v0] [API] Token balances fetch failed:", err.message)
      return []
    })

    const nftBalances: any[] = [] // NFT data excluded

    updateProgress("Fetching token transfers from all chains...")
    const tokenTransfers = await withTimeout(
      dataService.getTokenTransfers(address, timeRange),
      120000, // Increased timeout to 120s
      "Multi-Chain Token Transfers",
    ).catch((err) => {
      console.error("[v0] [API] Token transfers fetch failed:", err.message)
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

    if (transactions.length > 0) {
      const chainDistribution: Record<string, number> = {}
      transactions.forEach((tx: WalletTransaction) => {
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
    const analyticsData = await analyticsEngine.computeWrapped(
      address,
      transactions,
      tokenTransfers,
      nftTransfers,
      nftBalances,
      tokenBalances,
      timeRange,
    )
    console.log("[v0] [API] Multi-chain analytics computed successfully")

    const getSkillLevel = (score: number): string => {
      if (score >= 80) return "LEGEND"
      if (score >= 65) return "ELITE"
      if (score >= 50) return "PRO"
      if (score >= 35) return "ADVANCED"
      if (score >= 20) return "ROOKIE"
      return "BEGINNER"
    }

    const skillLevel = getSkillLevel(analyticsData.summary?.chainScore || 0)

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
          skill_level: skillLevel,

          // Transaction Stats
          total_transactions: analyticsData.transactions?.totalTransactions || 0,
          total_value_transferred_usd: analyticsData.transactions?.totalValueTransferredUSD || "0",
          largest_transaction_value_usd: analyticsData.transactions?.largestTransaction?.valueUSD || "0",
          largest_transaction_hash: analyticsData.transactions?.largestTransaction?.hash || null,
          first_transaction_date: analyticsData.summary?.firstTransactionDate?.toISOString() || null,
          last_transaction_date: analyticsData.summary?.lastTransactionDate?.toISOString() || null,
          most_active_hour: 0, // Property doesn't exist in analytics data
          most_active_day_of_week: analyticsData.summary?.mostActiveDayOfWeek || "Monday",

          // Activity Stats
          total_days_active: analyticsData.summary?.totalDaysActive || 0,
          longest_streak_days: analyticsData.summary?.longestStreakDays || 0,
          total_gas_spent_usd: analyticsData.summary?.totalGasSpentUSD || "0",
          average_gas_price_gwei: analyticsData.transactions?.averageGasPrice
            ? (Number.parseFloat(analyticsData.transactions.averageGasPrice) / 1e9).toFixed(2)
            : "0",

          // Token Stats
          unique_tokens_interacted: analyticsData.tokens?.uniqueTokensInteracted || 0,
          top_token_name: analyticsData.tokens?.topTokensByVolume?.[0]?.name || null,
          top_token_symbol: analyticsData.tokens?.topTokensByVolume?.[0]?.symbol || null,
          top_token_value_usd: analyticsData.tokens?.topTokensByVolume?.[0]?.volumeUSD || "0",
          total_token_transfers:
            (analyticsData.tokens?.totalTokensReceived || 0) + (analyticsData.tokens?.totalTokensSent || 0),

          // NFT Stats
          unique_nfts_owned: analyticsData.nfts?.totalNFTsReceived || 0,
          unique_collections_owned: analyticsData.nfts?.uniqueCollectionsOwned || 0,
          total_nft_transfers:
            (analyticsData.nfts?.totalNFTsMinted || 0) +
            (analyticsData.nfts?.totalNFTsReceived || 0) +
            (analyticsData.nfts?.totalNFTsSent || 0),
          most_active_collection_name: analyticsData.nfts?.topCollections?.[0]?.name || null,
          most_active_collection_transfers: analyticsData.nfts?.topCollections?.[0]?.itemCount || 0,

          // DeFi Stats
          unique_protocols_used: analyticsData.defi?.totalProtocolsUsed || 0,
          total_defi_interactions:
            analyticsData.defi?.topProtocols?.reduce((sum, p) => sum + (p.interactionCount || 0), 0) || 0,
          top_protocol_name: analyticsData.defi?.topProtocols?.[0]?.protocolName || null,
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
    console.error("[v0] [API] - NODE_ENV:", process.env.NODE_ENV)
    console.error("[v0] [API] - VERCEL_ENV:", process.env.VERCEL_ENV)
    console.error("[v0] [API] ========== API REQUEST END (ERROR) ==========")

    const isConfigError = error instanceof Error && error.message.includes("ETHERSCAN_API_KEY")

    return NextResponse.json(
      {
        error: isConfigError ? "Configuration Error" : "Failed to fetch wrapped data",
        details: error instanceof Error ? error.message : "Unknown error",
        hint: isConfigError
          ? "Add ETHERSCAN_API_KEY to your Vercel project environment variables"
          : "Check server logs for detailed error information",
        debugInfo: {
          hasEtherscanKey: !!process.env.ETHERSCAN_API_KEY,
          environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
        },
      },
      { status: 500 },
    )
  }
}
