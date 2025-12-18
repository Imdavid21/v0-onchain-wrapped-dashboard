"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { ArrowUpRight, Repeat, FileCode, ImageIcon } from "lucide-react"

interface TimelineCardProps {
  data: WrappedData | null
}

export function TimelineCard({ data }: TimelineCardProps) {
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]

  const monthlyData = data?.transactions?.transactionsByMonth || []
  const txTypes = data?.transactions?.transactionTypes

  const activities = [
    { label: "TRANSFERS", value: txTypes?.transfers || 0, icon: ArrowUpRight, color: "bg-crosshatch-dense" },
    { label: "SWAPS", value: txTypes?.swaps || 0, icon: Repeat, color: "bg-hatch" },
    { label: "NFT MINTS", value: txTypes?.nftMints || 0, icon: ImageIcon, color: "bg-crosshatch-light" },
    { label: "DEFI", value: txTypes?.defiInteractions || 0, icon: FileCode, color: "bg-crosshatch" },
  ]

  const monthlyActivity = months.map((month, index) => {
    const found = monthlyData.find((m) => {
      const monthNum = new Date(m.month + "-01").getMonth()
      return monthNum === index
    })
    return {
      month,
      transactions: found ? found.transactionCount : 0,
    }
  })

  const maxTx = Math.max(...monthlyActivity.map((m) => m.transactions), 1)
  const totalActivities = activities.reduce((sum, a) => sum + a.value, 0) || 1
  // </CHANGE>

  return (
    <div className="blueprint-card p-12 space-y-8 animate-blueprint-fade">
      <div>
        <h2 className="text-4xl font-black uppercase tracking-tight mb-2 font-mono">TIMELINE</h2>
        <p className="text-sm font-mono uppercase tracking-wider opacity-70">YOUR ONCHAIN JOURNEY</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {activities.map((activity) => (
          <div key={activity.label} className="space-y-3">
            <div className={`w-16 h-16 border-4 border-foreground flex items-center justify-center ${activity.color}`}>
              <activity.icon className="w-8 h-8" />
            </div>
            <div>
              <p className="text-3xl font-bold font-mono">{activity.value}</p>
              <p className="text-xs font-mono uppercase tracking-wider opacity-70">{activity.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-xl font-bold uppercase tracking-tight mb-6 font-mono">MONTHLY ACTIVITY</h3>
        <div className="flex items-end justify-between gap-2 h-48">
          {monthlyActivity.map((item) => (
            <div key={item.month} className="flex-1 flex flex-col items-center gap-2 group">
              <div
                className="w-full border-4 border-foreground bg-hatch transition-all duration-300 group-hover:bg-crosshatch"
                style={{
                  height: `${(item.transactions / maxTx) * 100}%`,
                  minHeight: item.transactions > 0 ? "8%" : "0%",
                }}
              />
              <span className="text-[10px] font-mono font-bold">{item.month}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t-4 border-foreground pt-6 space-y-4">
        <h3 className="text-xl font-bold uppercase tracking-tight font-mono">ACTIVITY BREAKDOWN</h3>
        <div className="space-y-3">
          {activities.map((activity, index) => (
            <div key={activity.label} className="space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono uppercase tracking-wider">{activity.label}</span>
                <span className="text-sm font-bold font-mono">
                  {activity.value} ({Math.round((activity.value / totalActivities) * 100)}%)
                </span>
              </div>
              <div className="h-4 border-2 border-foreground overflow-hidden">
                <div
                  className={`h-full ${activity.color} transition-all duration-500`}
                  style={{
                    width: `${(activity.value / totalActivities) * 100}%`,
                    transitionDelay: `${index * 100}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
