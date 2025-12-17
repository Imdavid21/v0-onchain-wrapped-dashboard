import { type NextRequest, NextResponse } from "next/server"
import { MoralisService } from "@/lib/api/moralis-service"
import type { IBlockchainDataService } from "@/lib/api/data-service.interface"

const CACHE_VALIDITY_HOURS = 24

async function getDataService(): Promise<IBlockchainDataService> {
  console.log("[v0] [API] Initializing Moralis data service")

  try {
    const service = new MoralisService()
    console.log("[v0] [API] Moralis service initialized successfully")
    return service
  } catch (error) {
    console.error("[v0] [API] FAILED to initialize Moralis service:", error)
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

export async function GET(request: NextRequest, { params }: { params: Promise<{ address: string }> }) {
  try {
    console.log("[v0] [API] ========== API REQUEST START ==========")

    const { address } = await params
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
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
      label: "2025",
    }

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

    console.log("[v0] [API] Starting parallel data fetching...")
    const startTime = Date.now()

    const fetchPromises = [
      withTimeout(dataService.getTransactions(address, timeRange), 30000, "Transactions").catch((err) => {
        console.error("[v0] [API] Transactions fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getTokenBalances(address), 15000, "Token Balances").catch((err) => {
        console.error("[v0] [API] Token balances fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getNFTBalances(address), 15000, "NFT Balances").catch((err) => {
        console.error("[v0] [API] NFT balances fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getTokenTransfers(address, timeRange), 20000, "Token Transfers").catch((err) => {
        console.error("[v0] [API] Token transfers fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getNFTTransfers(address, timeRange), 20000, "NFT Transfers").catch((err) => {
        console.error("[v0] [API] NFT transfers fetch failed:", err.message)
        return []
      }),
    ]

    const [transactions, tokenBalances, nftBalances, tokenTransfers, nftTransfers] = await Promise.all(fetchPromises)

    const fetchTime = Date.now() - startTime
    console.log("[v0] [API] Data fetching completed in", fetchTime, "ms")

    console.log(
      "[v0] [API] Data fetched - Transactions:",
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

    const rawData = {
      address,
      transactions,
      tokenBalances,
      nftBalances,
      tokenTransfers,
      nftTransfers,
    }

    // Process raw data through analytics engine
    console.log("[v0] [API] Processing analytics...")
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
    console.log("[v0] [API] Analytics computed successfully")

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
        })

        if (statsError) {
          console.warn("[v0] [API] Failed to save user stats:", statsError.message)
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
        console.warn("[v0] [API] Data save failed:", err)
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
    console.error("[v0] [API] ========== API REQUEST END (ERROR) ==========")
    return NextResponse.json(
      { error: "Failed to fetch wrapped data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
