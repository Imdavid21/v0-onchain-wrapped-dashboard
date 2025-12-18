"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Activity, TrendingUp, Calendar } from "lucide-react"
import { formatTransactionCount } from "@/lib/utils/format"

interface ActivitySectionProps {
  data: OnchainWrappedData
}

export function ActivitySection({ data }: ActivitySectionProps) {
  const stats = {
    totalTransactions: data?.transactions?.totalTransactions || 0,
    activeDays: data?.summary?.totalDaysActive || 0,
    avgPerDay:
      (data?.summary?.totalDaysActive || 0) > 0
        ? ((data?.transactions?.totalTransactions || 0) / data.summary.totalDaysActive).toFixed(1)
        : "0",
    mostActiveDay: data?.summary?.mostActiveDayOfWeek || "N/A",
  }

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Your Activity</h2>
        <p className="text-muted-foreground">How active were you onchain?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <div className="flex items-center justify-between">
            <Activity className="w-8 h-8 text-primary" />
          </div>
          <div>
            <div className="text-5xl font-bold text-primary">{formatTransactionCount(stats.totalTransactions)}</div>
            <p className="text-sm text-muted-foreground mt-2">Total Transactions</p>
          </div>
        </Card>

        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <div className="flex items-center justify-between">
            <Calendar className="w-8 h-8 text-chart-2" />
          </div>
          <div>
            <div className="text-5xl font-bold text-chart-2">{stats.activeDays}</div>
            <p className="text-sm text-muted-foreground mt-2">Active Days</p>
          </div>
        </Card>

        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <div className="flex items-center justify-between">
            <TrendingUp className="w-8 h-8 text-chart-3" />
          </div>
          <div>
            <div className="text-5xl font-bold text-chart-3">{stats.avgPerDay}</div>
            <p className="text-sm text-muted-foreground mt-2">Avg Transactions/Day</p>
          </div>
        </Card>

        <Card className="p-8 space-y-4 bg-card/50 backdrop-blur">
          <div className="flex items-center justify-between">
            <Calendar className="w-8 h-8 text-chart-4" />
          </div>
          <div>
            <div className="text-3xl font-bold text-chart-4">{stats.mostActiveDay}</div>
            <p className="text-sm text-muted-foreground mt-2">Your Most Active Day</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
