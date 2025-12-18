"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { ArrowUpRight, Repeat, Users, FileCode, ImageIcon } from "lucide-react"

interface ActivityCardProps {
  data: WrappedData | null // Allow null data to prevent type errors
  isLoading?: boolean
}

export function ActivityCard({ data, isLoading }: ActivityCardProps) {
  const txTypes = data?.transactions?.transactionTypes

  const activities = [
    { label: "TRANSFERS", value: txTypes?.transfers || 0, icon: ArrowUpRight },
    { label: "SWAPS", value: txTypes?.swaps || 0, icon: Repeat },
    { label: "NFT MINTS", value: txTypes?.nftMints || 0, icon: ImageIcon },
    { label: "DEFI", value: txTypes?.defiInteractions || 0, icon: FileCode },
  ]

  const totalActivities = activities.reduce((sum, a) => sum + a.value, 0) || 1

  if (isLoading) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "300ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground/30" />
          <h2 className="text-xl font-bold uppercase tracking-wider">ACTIVITY BREAKDOWN</h2>
          <div className="h-px flex-1 bg-foreground/30" />
        </div>

        <div className="space-y-6">
          {/* Activity bars skeleton */}
          <div className="space-y-4">
            {[1, 2, 3, 4].map((index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-24 bg-foreground/10 rounded animate-pulse" />
                  <div className="h-8 w-12 bg-foreground/10 rounded animate-pulse" />
                </div>
                <div className="h-8 border-2 border-foreground/30 rounded relative overflow-hidden">
                  <div className="h-full w-1/4 bg-foreground/20 animate-pulse" />
                </div>
              </div>
            ))}
          </div>

          {/* Stats grid skeleton */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t-2 border-foreground/30">
            <div className="border-2 border-foreground/30 p-4 space-y-1">
              <div className="h-4 w-20 bg-foreground/10 rounded animate-pulse" />
              <div className="h-10 w-16 bg-foreground/10 rounded animate-pulse" />
            </div>
            <div className="border-2 border-foreground/30 p-4 space-y-1">
              <div className="h-4 w-16 bg-foreground/10 rounded animate-pulse" />
              <div className="h-10 w-12 bg-foreground/10 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "300ms" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 bg-foreground/30" />
          <h2 className="text-xl font-bold uppercase tracking-wider">ACTIVITY BREAKDOWN</h2>
          <div className="h-px flex-1 bg-foreground/30" />
        </div>

        <div className="space-y-6">
          {/* Placeholder for no data */}
          <p className="text-center text-sm opacity-60">No data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="blueprint-card p-6 animate-blueprint-fade relative" style={{ animationDelay: "300ms" }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-foreground" />
        <h2 className="text-xl font-bold uppercase tracking-wider">ACTIVITY BREAKDOWN</h2>
        <div className="h-px flex-1 bg-foreground" />
      </div>

      <div className="space-y-6">
        {/* Activity bars with technical measurements */}
        <div className="space-y-4">
          {activities.map((activity) => {
            const percentage = (activity.value / totalActivities) * 100
            return (
              <div key={activity.label} className="space-y-2 group">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider">
                    <activity.icon className="w-5 h-5" strokeWidth={2.5} />
                    {activity.label}
                  </span>
                  <span className="font-black text-xl">{activity.value}</span>
                </div>
                <div className="relative">
                  {/* Progress bar with technical border */}
                  <div className="h-8 border-2 border-foreground overflow-hidden relative">
                    <div
                      className="h-full bg-crosshatch-dense transition-all duration-1000"
                      style={{ width: `${percentage}%` }}
                    />
                    {/* Percentage label */}
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-black">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t-2 border-foreground">
          <div className="border-2 border-foreground p-4 space-y-1">
            <div className="flex items-center gap-2 opacity-60">
              <Users className="w-4 h-4" strokeWidth={2.5} />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">UNIQUE WALLETS</span>
            </div>
            <p className="text-3xl font-black">{data.social?.uniqueWalletsInteractedWith || 0}</p>
          </div>

          <div className="border-2 border-foreground p-4 space-y-1">
            <div className="flex items-center gap-2 opacity-60">
              <FileCode className="w-4 h-4" strokeWidth={2.5} />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">PROTOCOLS</span>
            </div>
            <p className="text-3xl font-black">{data.defi?.totalProtocolsUsed || 0}</p>
          </div>
        </div>

        {/* Top protocols tags */}
        {data.defi?.topProtocols && data.defi.topProtocols.length > 0 && (
          <div className="space-y-3 pt-4 border-t-2 border-dashed border-foreground/30">
            <p className="text-annotation">TOP PROTOCOLS</p>
            <div className="flex flex-wrap gap-2">
              {data.defi.topProtocols.slice(0, 5).map((protocol) => (
                <span
                  key={protocol.protocolName}
                  className="border-2 border-foreground px-3 py-1.5 text-sm font-bold uppercase tracking-wide hover:bg-crosshatch transition-colors duration-200 cursor-pointer"
                >
                  {protocol.protocolName}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
