import { type NextRequest, NextResponse } from "next/server"
import { MoralisService } from "@/lib/api/moralis-service"
import { computeWrappedAnalytics } from "@/lib/analytics/wrapped-analytics"
import type { IBlockchainDataService } from "@/lib/api/data-service.interface"
import { resolveAddressOrName, isValidAddress } from "@/lib/utils/address-resolver"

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

export async function GET(request: NextRequest, { params }: { params: { address: string } }) {
  try {
    console.log("[v0] [API] ========== API REQUEST START ==========")

    const { address: inputAddress } = params
    const { searchParams } = new URL(request.url)
    const forceRefresh = searchParams.get("refresh") === "true"

    if (!inputAddress) {
      console.error("[v0] [API] ERROR: No address provided")
      return NextResponse.json({ error: "Address is required" }, { status: 400 })
    }

    console.log("[v0] [API] Resolving address/name:", inputAddress)
    let address: string | null = inputAddress

    if (!isValidAddress(inputAddress)) {
      // Try to resolve as ENS/Basename
      address = await resolveAddressOrName(inputAddress)

      if (!address) {
        console.error("[v0] [API] ERROR: Failed to resolve name to address:", inputAddress)
        return NextResponse.json(
          { error: "Invalid address or name. Could not resolve to an Ethereum address." },
          { status: 400 },
        )
      }

      console.log("[v0] [API] Successfully resolved", inputAddress, "to", address)
    }

    // Normalize to lowercase for consistency
    address = address.toLowerCase()

    console.log("[v0] [API] Fetching wrapped data for address:", address)

    if (!forceRefresh) {
      const supabase = await getSupabaseClient()
      if (supabase) {
        try {
          const { data: cachedData, error: cacheError } = await supabase
            .from("wrapped_data_cache")
            .select("*")
            .eq("address", address)
            .maybeSingle() // Use maybeSingle() instead of single() to handle 0 rows

          if (cachedData && !cacheError && cachedData.data) {
            const cacheAge = Date.now() - new Date(cachedData.updated_at).getTime()
            const cacheValidMs = CACHE_VALIDITY_HOURS * 60 * 60 * 1000

            const hasTransactions = cachedData.data?.transactions?.totalTransactions > 0

            if (cacheAge < cacheValidMs && hasTransactions) {
              console.log("[v0] [API] Returning valid cached data (age:", Math.floor(cacheAge / 1000 / 60), "minutes)")
              return NextResponse.json(cachedData.data)
            } else if (!hasTransactions) {
              console.log("[v0] [API] Cached data is empty, fetching fresh data")
            } else {
              console.log("[v0] [API] Cached data expired, fetching fresh data")
            }
          } else if (cacheError) {
            console.warn("[v0] [API] Cache query error:", cacheError.message)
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
    const analyticsData = await computeWrappedAnalytics(rawData)
    console.log("[v0] [API] Analytics computed successfully")

    const supabase = await getSupabaseClient()
    if (supabase) {
      try {
        const { error: upsertError } = await supabase.from("wrapped_data_cache").upsert(
          {
            address: address,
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
          console.log("[v0] [API] Cached data includes:", {
            transactions: analyticsData.transactions?.totalTransactions || 0,
            tokens: analyticsData.tokens?.uniqueTokensInteracted || 0,
            nfts: analyticsData.nfts?.uniqueCollectionsOwned || 0,
            score: analyticsData.summary?.chainScore || 0,
          })
        }
      } catch (err) {
        console.warn("[v0] [API] Cache save failed:", err)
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
