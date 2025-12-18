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
      const response = await fetch(url)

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
            errorMessage = "Server configuration issue - API keys may not be configured"
          } else if (response.status === 429) {
            errorMessage = "Rate limit exceeded - try again in a moment"
          } else if (response.status === 400) {
            errorMessage = "Invalid wallet address format"
          } else {
            errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`
          }
        }

        const finalError = new Error(errorMessage)
        ;(finalError as any).details = details
        throw finalError
      }

      const rawData = await response.json()
      console.log("[v0] [Hook] Successfully fetched wrapped data", {
        score: rawData?.summary?.chainScore,
        transactions: rawData?.transactions?.totalTransactions,
      })

      // Data is already processed by the API route
      return rawData as OnchainWrappedData
    },
    enabled: !!address,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    gcTime: 1000 * 60 * 10, // Keep 10 minutes in cache
  })
}
