"use client"

import type { WrappedData } from "@/types/onchain-wrapped"
import { Activity, TrendingUp, Flame, Calendar, Zap, Users, DollarSign, ArrowDownRight } from "lucide-react"

interface InsightsSectionProps {
  data: WrappedData
}

export function InsightsSection({ data }: InsightsSectionProps) {
  const formatCurrency = (value: number) => {
    if (value >= 1000) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
    } else if (value >= 1) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
    } else if (value >= 0.01) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })
    } else {
      return value.toLocaleString(undefined, { maximumFractionDigits: 4, minimumFractionDigits: 2 })
    }
  }

  const insights = [
    {
      label: "TRANSACTIONS",
      value: data.transactions?.totalTransactions || 0,
      icon: Activity,
    },
    ...(data.tokens?.topTokensByTransactionCount?.[0]?.symbol &&
    data.tokens.topTokensByTransactionCount[0].symbol !== "TOKEN" &&
    !data.tokens.topTokensByTransactionCount[0].symbol.startsWith("0x")
      ? [
          {
            label: "TOP TOKEN TRADED",
            value: data.tokens.topTokensByTransactionCount[0].symbol,
            suffix: ` (${data.tokens.topTokensByTransactionCount[0].transactionCount}x)`,
            icon: TrendingUp,
          },
        ]
      : []),
    {
      label: "TOTAL VOLUME",
      value: Number.parseFloat(data.transactions?.totalValueTransferredUSD || "0"),
      prefix: "$",
      icon: ArrowDownRight,
    },
    {
      label: "GAS SPENT",
      value: Number.parseFloat(data.summary?.totalGasSpentUSD || "0"),
      prefix: "$",
      icon: Flame,
    },
    {
      label: "ACTIVE DAYS",
      value: `${data.summary?.totalDaysActive || 0}/365`,
      icon: Calendar,
    },
    {
      label: "MOST ACTIVE DAY",
      value: data.summary?.mostActiveDayOfWeek || "N/A",
      description: `${data.transactions?.mostActiveDay?.transactionCount || 0} txs`,
      icon: Zap,
    },
    {
      label: "TOP PROTOCOL",
      value: data.defi?.topProtocols?.[0]?.protocolName || "N/A",
      description: `${data.defi?.topProtocols?.[0]?.interactionCount || 0} uses`,
      icon: TrendingUp,
    },
    {
      label: "BIGGEST TX",
      value: data.transactions?.largestTransaction?.valueUSD
        ? `$${formatCurrency(Number.parseFloat(data.transactions.largestTransaction.valueUSD))}`
        : "N/A",
      description: data.transactions?.largestTransaction?.type || "transaction",
      icon: DollarSign,
    },
    {
      label: "WALLETS INTERACTED",
      value: data.social?.uniqueWalletsInteractedWith || 0,
      description: "unique addresses",
      icon: Users,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black uppercase tracking-wide">Your Activity</h2>
        <p className="text-sm font-mono uppercase tracking-wider opacity-60">Onchain insights and metrics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {insights.map((insight, index) => (
          <div
            key={insight.label}
            className="border-2 border-foreground rounded-lg p-5 bg-background hover:bg-hatch/30 transition-all relative group animate-blueprint-fade"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-foreground/20 group-hover:bg-foreground/40 transition-colors" />
            <div className="flex flex-col gap-3 pl-2">
              <div className="flex items-center gap-2">
                <insight.icon className="w-5 h-5 flex-shrink-0" strokeWidth={2.5} />
                <span className="text-xs font-mono font-bold uppercase tracking-widest leading-tight">
                  {insight.label}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-2xl font-black block">
                  {insight.prefix}
                  {typeof insight.value === "string"
                    ? insight.value
                    : insight.suffix === "%"
                      ? insight.value.toFixed(1)
                      : insight.prefix === "$"
                        ? formatCurrency(insight.value)
                        : insight.value.toLocaleString()}
                  {insight.suffix}
                </span>
                {insight.description && <p className="text-xs font-mono opacity-50">{insight.description}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
