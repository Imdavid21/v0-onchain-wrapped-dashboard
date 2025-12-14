"use client"

import { useQuery } from "@tanstack/react-query"
import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { computeWrappedAnalytics } from "@/lib/analytics/wrapped-analytics"

export function useWrappedData(address?: string) {
  return useQuery({
    queryKey: ["wrapped-data", address],
    queryFn: async () => {
      if (!address) throw new Error("No address provided")

      // Fetch data from API route
      const response = await fetch(`/api/wrapped/${address}`)

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error("Failed to fetch wrapped data")
      }

      const rawData = await response.json()

      try {
        const wrappedData = await computeWrappedAnalytics(rawData)
        return wrappedData as OnchainWrappedData
      } catch (error) {
        throw new Error("Failed to compute wrapped analytics")
      }
    },
    enabled: !!address,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  })
}
