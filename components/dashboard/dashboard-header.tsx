"use client"

import type { WrappedData } from "@/types/onchain-wrapped"

interface DashboardHeaderProps {
  address?: string
  data: WrappedData
}

export function DashboardHeader({ address, data }: DashboardHeaderProps) {
  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`

  const formatDate = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  }

  return (
    <div className="relative text-center space-y-6 py-12 animate-blueprint-fade">
      {/* Technical corner brackets */}
      <div className="guide-corners" />

      {/* Main title with outlined text effect */}
      <div className="space-y-3">
        <h1 className="text-6xl font-black uppercase tracking-wider text-outlined-hatched">ONCHAIN WRAPPED</h1>
        <div className="flex items-center justify-center gap-3">
          <div className="h-px w-12 bg-foreground" />
          <p className="text-2xl font-bold uppercase tracking-widest">{data.timeRange?.label || "2025"}</p>
          <div className="h-px w-12 bg-foreground" />
        </div>
      </div>

      {/* Wallet address badge */}
      {address && (
        <div className="inline-block border-2 border-foreground px-6 py-3 bg-crosshatch-light relative">
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-foreground bg-background rotate-45" />
          <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-foreground bg-background rotate-45" />
          <span className="font-mono text-lg font-bold uppercase tracking-widest">{formatAddress(address)}</span>
        </div>
      )}

      {/* Technical annotation */}
      {data.summary?.firstTransactionDate && (
        <div className="text-annotation">ACTIVITY SINCE {formatDate(data.summary.firstTransactionDate)}</div>
      )}
    </div>
  )
}
