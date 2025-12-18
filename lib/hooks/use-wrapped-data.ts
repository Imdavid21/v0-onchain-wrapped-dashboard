"use client"

import { useQuery } from "@tanstack/react-query"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"

export function useWrappedData(address?: string) {
  return useQuery({
    queryKey: ["wrapped-data", address, "v2"], // Added version to invalidate cache
    queryFn: async () => {
      if (!address) throw new Error("No address provided")

      console.log("[v0] [Hook] Fetching wrapped data for:", address)

      // Fetch data from API route
      const response = await fetch(`/api/wrapped/${address}`)

      if (!response.ok) {
        let errorMessage = "Failed to fetch wrapped data"
        try {
          const errorData = await response.json()

          // Check if this is a configuration error
          if (errorData.error === "Configuration Error: Missing API Key" || errorData.error === "Configuration Error") {
            errorMessage =
              "⚙️ Configuration Error: ETHERSCAN_API_KEY is not set in your Vercel project. Please add it in your project's environment variables."
            console.error("[v0] [Hook] Configuration error detected:", errorData)
          } else {
            errorMessage = errorData.details || errorData.error || errorMessage
          }

          console.error("[v0] [Hook] API error:", errorMessage, errorData)
        } catch (e) {
          const errorText = await response.text()
          console.error("[v0] [Hook] API error (text):", errorText)
          errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      const rawData = await response.json()
      console.log("[v0] [Hook] Successfully fetched wrapped data")

      // Data is already processed by the API route
      return rawData as OnchainWrappedData
    },
    enabled: !!address,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  })
}
