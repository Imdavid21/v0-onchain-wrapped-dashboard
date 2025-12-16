"use client"

import { useQuery } from "@tanstack/react-query"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"

export function useWrappedData(address?: string) {
  return useQuery({
    queryKey: ["wrapped-data", address, "v2"],
    queryFn: async () => {
      if (!address) throw new Error("No address provided")

      console.log("[v0] Fetching wrapped data for:", address)

      const response = await fetch(`/api/wrapped/${address}`)

      if (!response.ok) {
        let errorMessage = "Failed to fetch wrapped data"
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorData.details || errorMessage
          console.error("[v0] API error:", errorData)
        } catch {
          const errorText = await response.text()
          console.error("[v0] API error text:", errorText)
        }
        throw new Error(errorMessage)
      }

      const rawData = await response.json()
      console.log("[v0] Successfully fetched wrapped data")

      return rawData as OnchainWrappedData
    },
    enabled: !!address,
    staleTime: 1000 * 60 * 5,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  })
}
