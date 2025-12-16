import { type NextRequest, NextResponse } from "next/server"
import { AlchemyDataService } from "@/lib/api/alchemy-service"
import { GoldRushDataService } from "@/lib/api/goldrush-service"
import { computeWrappedAnalytics } from "@/lib/analytics/wrapped-analytics"
import type { IBlockchainDataService } from "@/lib/api/data-service.interface"

const CACHE_VALIDITY_HOURS = 24

async function getDataService(): Promise<IBlockchainDataService> {
  if (process.env.ALCHEMY_API_KEY && process.env.ALCHEMY_API_KEY.length >= 30) {
    return new AlchemyDataService()
  } else if (process.env.GOLDRUSH_API_KEY && process.env.GOLDRUSH_API_KEY.length > 0) {
    return new GoldRushDataService()
  } else {
    // Default to GoldRush
    return new GoldRushDataService()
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
    const { address } = await params

    if (!address) {
      return NextResponse.json({ error: "Address is required" }, { status: 400 })
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid Ethereum address" }, { status: 400 })
    }

    console.log("[API] Fetching wrapped data for address:", address)

    const supabase = await getSupabaseClient()

    if (supabase) {
      try {
        const { data: cachedData, error: cacheError } = await supabase
          .from("wrapped_cache")
          .select("wrapped_data, updated_at")
          .eq("address", address.toLowerCase())
          .single()

        if (!cacheError && cachedData) {
          const cacheAge = Date.now() - new Date(cachedData.updated_at).getTime()
          const cacheAgeHours = cacheAge / (1000 * 60 * 60)

          // If cache is valid (less than 24 hours old), return cached data
          if (cacheAgeHours < CACHE_VALIDITY_HOURS) {
            console.log(`[API] Returning cached data for ${address} (${cacheAgeHours.toFixed(2)} hours old)`)
            return NextResponse.json(cachedData.wrapped_data)
          } else {
            console.log(
              `[API] Cache expired for ${address} (${cacheAgeHours.toFixed(2)} hours old), fetching fresh data`,
            )
          }
        } else {
          console.log(`[API] No cache found for ${address}, fetching fresh data`)
        }
      } catch (cacheError) {
        console.warn("[API] Cache lookup failed, continuing without cache:", cacheError)
      }
    } else {
      console.log("[API] Supabase not configured, skipping cache lookup")
    }

    const timeRange = {
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-12-31"),
      label: "2025",
    }

    const dataService = await getDataService()

    // Add timeout wrapper for external API calls
    const withTimeout = (promise: Promise<any>, timeoutMs: number, label: string): Promise<any> => {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs)
      })
      return Promise.race([promise, timeoutPromise])
    }

    console.log("[API] Starting parallel data fetching...")

    const fetchPromises = [
      withTimeout(dataService.getTransactions(address, timeRange), 30000, "Transactions").catch((err) => {
        console.warn("[API] Transactions fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getTokenBalances(address), 15000, "Token Balances").catch((err) => {
        console.warn("[API] Token balances fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getNFTBalances(address), 15000, "NFT Balances").catch((err) => {
        console.warn("[API] NFT balances fetch failed:", err.message)
        return []
      }),
      // Try Alchemy first for token transfers (better support), fall back to main service
      withTimeout(
        (async () => {
          const alchemyService = new AlchemyDataService()
          try {
            const result = await alchemyService.getTokenTransfers(address, timeRange)
            if (result.length > 0) return result
          } catch (error) {
            console.warn("[API] Alchemy token transfers failed, trying fallback:", (error as Error).message)
          }
          // Fallback to main service
          return await dataService.getTokenTransfers(address, timeRange)
        })(),
        20000,
        "Token Transfers",
      ).catch((err) => {
        console.warn("[API] Token transfers fetch failed:", err.message)
        return []
      }),
      withTimeout(dataService.getNFTTransfers(address, timeRange), 20000, "NFT Transfers").catch((err) => {
        console.warn("[API] NFT transfers fetch failed:", err.message)
        return []
      }),
    ]

    const [transactions, tokenBalances, nftBalances, tokenTransfers, nftTransfers] = await Promise.all(fetchPromises)

    console.log("[API] Data fetching completed")

    console.log(
      "[API] Data fetched - Transactions:",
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
    const analyticsData = await computeWrappedAnalytics(rawData)

    if (supabase) {
      try {
        const { error: upsertError } = await supabase.from("wrapped_cache").upsert(
          {
            address: address.toLowerCase(),
            wrapped_data: analyticsData,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "address",
          },
        )

        if (upsertError) {
          console.warn("[API] Failed to cache data:", upsertError.message)
        } else {
          console.log("[API] Successfully cached data for", address)
        }
      } catch (cacheError) {
        console.warn("[API] Failed to save to cache:", cacheError)
        // Don't fail the request if caching fails
      }
    }

    return NextResponse.json(analyticsData)
  } catch (error) {
    console.error("[API] Error in wrapped API route:", error)
    return NextResponse.json(
      { error: "Failed to fetch wrapped data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
