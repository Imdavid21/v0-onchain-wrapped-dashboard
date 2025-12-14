"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"
import { Card } from "@/components/ui/card"
import { Trophy, Star, Zap, Crown } from "lucide-react"

interface MilestonesSectionProps {
  data: OnchainWrappedData
}

const iconMap = {
  trophy: Trophy,
  star: Star,
  zap: Zap,
  crown: Crown,
}

export function MilestonesSection({ data }: MilestonesSectionProps) {
  const milestones = data.milestones.map((m) => ({
    icon: iconMap[m.icon as keyof typeof iconMap] || Trophy,
    title: m.title,
    date: m.date.toLocaleDateString(),
    rarity: m.rarity,
    color: m.rarity === "legendary" ? "text-chart-4" : m.rarity === "rare" ? "text-chart-2" : "text-chart-1",
  }))

  return (
    <div className="space-y-8 animate-scale-in">
      <div className="text-center space-y-2">
        <h2 className="text-5xl md:text-6xl font-bold">Milestones</h2>
        <p className="text-muted-foreground">Your achievements in 2025</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {milestones.map((milestone, index) => {
          const Icon = milestone.icon
          return (
            <Card key={index} className="p-6 space-y-4 bg-card/50 backdrop-blur hover:bg-card/80 transition-colors">
              <div className="flex items-start justify-between">
                <Icon className={`w-10 h-10 ${milestone.color}`} />
                <span
                  className={`text-xs font-semibold px-2 py-1 rounded-full bg-secondary ${milestone.color} capitalize`}
                >
                  {milestone.rarity}
                </span>
              </div>
              <div>
                <h3 className="text-2xl font-bold">{milestone.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{milestone.date}</p>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
