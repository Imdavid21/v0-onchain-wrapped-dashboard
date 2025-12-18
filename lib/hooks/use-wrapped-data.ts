"use client"

import { useQuery } from "@tanstack/react-query"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"

export function useWrappedData(address?: string, forceRefresh = false) {
  return useQuery({
    queryKey: ["wrapped-data", address, "v2", forceRefresh],
    queryFn: async () => {
      if (!address) throw new Error("No address provided")

      console.log("[v0] [Hook] Fetching wrapped data for:", address)

      const url = `/api/wrapped/${address}${forceRefresh ? "?refresh=true" : ""}`
      console.log("[v0] [Hook] Request URL:", url)
      console.log("[v0] [Hook] Starting fetch...")

      const response = await fetch(url)
      console.log("[v0] [Hook] Response received:", {
        status: response.status,
        statusText: response.statusText,
        headers: {
          contentType: response.headers.get("content-type"),
        },
      })

      if (!response.ok) {
        let errorMessage = "Failed to fetch wrapped data"
        let details = ""

        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorData.details || errorMessage
          details = errorData.hint || ""
          console.error("[v0] [Hook] API error:", { errorMessage, details, status: response.status })
        } catch (e) {
          const errorText = await response.text()
          console.error("[v0] [Hook] API error (text response):", errorText, `Status: ${response.status}`)

          if (response.status === 500) {
            errorMessage = "Server error: Check that all API keys (ETHERSCAN_API_KEY) are configured in deployment"
          } else if (response.status === 429) {
            errorMessage = "Rate limit exceeded - try again in a moment"
          } else if (response.status === 400) {
            errorMessage = "Invalid wallet address format - use 0x... address"
          } else if (response.status === 504) {
            errorMessage = "Gateway timeout - API service may be overloaded, try again"
          } else if (response.status === 408) {
            errorMessage = "Request timeout - API call took too long"
          } else {
            errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`
          }
        }

        const finalError = new Error(errorMessage)
        ;(finalError as any).details = details
        throw finalError
      }

      const rawData = await response.json()

      console.log("[v0] [Hook] Response data structure:", {
        hasSummary: !!rawData?.summary,
        hasTransactions: !!rawData?.transactions,
        chainScore: rawData?.summary?.chainScore,
        totalTx: rawData?.transactions?.totalTransactions,
        keys: Object.keys(rawData || {}),
      })

      if (rawData?.error) {
        console.error("[v0] [Hook] API returned error response:", rawData)
        throw new Error(rawData.error + (rawData.details ? `: ${rawData.details}` : ""))
      }

      if (!rawData?.summary) {
        console.error("[v0] [Hook] CRITICAL: Missing summary object in response!")
        console.error("[v0] [Hook] Raw response keys:", Object.keys(rawData || {}))
        console.error("[v0] [Hook] This indicates the API /wrapped/[address] endpoint returned incomplete data")
        console.error("[v0] [Hook] Expected structure: { summary: { chainScore: number }, transactions: {...}, ... }")
        console.error("[v0] [Hook] Received structure keys:", Object.keys(rawData))
        throw new Error("Invalid response structure - missing summary data. Check API logs for details.")
      }

      if (typeof rawData.summary.chainScore !== "number") {
        console.error("[v0] [Hook] CRITICAL: chainScore is not a number!", {
          type: typeof rawData.summary.chainScore,
          value: rawData.summary.chainScore,
        })
        console.error("[v0] [Hook] Summary keys available:", Object.keys(rawData.summary))
        throw new Error(
          `Invalid chainScore: expected number, got ${typeof rawData.summary.chainScore}. Value: ${rawData.summary.chainScore}`,
        )
      }

      console.log("[v0] [Hook] Successfully fetched wrapped data", {
        score: rawData?.summary?.chainScore,
        transactions: rawData?.transactions?.totalTransactions,
        tokens: rawData?.tokens?.uniqueTokensInteracted,
        validData: !!(rawData?.transactions?.totalTransactions > 0),
      })

      return rawData as OnchainWrappedData
    },
    enabled: !!address,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
    gcTime: 1000 * 60 * 10, // Keep 10 minutes in cache
  })
}
