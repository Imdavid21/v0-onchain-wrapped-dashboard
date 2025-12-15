"use client"

import { useState, useEffect } from "react"
import { Trophy, Medal, Award, Search, TrendingUp } from "lucide-react"
import { useRouter } from "next/navigation"
import { useName } from "@coinbase/onchainkit/identity"
import { base } from "viem/chains"
import { getLeaderboard } from "@/lib/utils/leaderboard"

// Helper component to fetch and display basename
function UserDisplay({ address }: { address: string }) {
  const { data: basename, isLoading } = useName({
    address: address as `0x${string}`,
    chain: base,
  })

  const displayName = basename || `${address.slice(0, 6)}...${address.slice(-4)}`

  return <span className="font-mono text-sm">{isLoading ? "Loading..." : displayName}</span>
}

export function LeaderboardView() {
  const [entries, setEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchAddress, setSearchAddress] = useState("")
  const router = useRouter()

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const data = await getLeaderboard()
        setEntries(data)
      } catch (error) {
        console.error("[v0] Error loading leaderboard:", error)
      } finally {
        setLoading(false)
      }
    }

    loadLeaderboard()
  }, [])

  const handleViewProfile = (address: string) => {
    router.push(`/?address=${address}`)
  }

  const filteredEntries = searchAddress
    ? entries.filter((entry) => entry.address.toLowerCase().includes(searchAddress.toLowerCase()))
    : entries

  const rankedEntries = filteredEntries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }))

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-500" />
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />
      default:
        return <span className="text-2xl font-bold text-muted-foreground">#{rank}</span>
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 91) return "text-purple-600 dark:text-purple-400"
    if (score >= 71) return "text-green-600 dark:text-green-400"
    if (score >= 51) return "text-blue-600 dark:text-blue-400"
    if (score >= 31) return "text-yellow-600 dark:text-yellow-400"
    if (score >= 11) return "text-orange-600 dark:text-orange-400"
    return "text-gray-600 dark:text-gray-400"
  }

  const getScoreLabel = (score: number) => {
    if (score >= 91) return "LEGENDARY"
    if (score >= 71) return "ELITE"
    if (score >= 51) return "EXPERT"
    if (score >= 31) return "SKILLED"
    if (score >= 11) return "BEGINNER"
    return "NPC"
  }

  if (loading) {
    return (
      <div className="blueprint-card rounded-lg p-12 flex items-center justify-center animate-blueprint-fade">
        <div className="text-center space-y-4">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-foreground border-t-transparent"></div>
          <p className="font-mono uppercase tracking-wider text-sm opacity-70">Loading leaderboard...</p>
        </div>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="blueprint-card rounded-lg p-12 text-center animate-blueprint-fade">
        <div className="relative inline-block mb-6">
          <TrendingUp className="w-20 h-20 text-foreground" strokeWidth={2} />
          <div className="absolute -top-2 -right-2 w-8 h-8 border-2 border-foreground bg-background rotate-45" />
        </div>
        <h2 className="text-3xl font-black uppercase tracking-wider mb-3">No Leaderboard Data Yet</h2>
        <p className="font-mono text-sm opacity-70 mb-8 max-w-md mx-auto">
          Generate your first wrapped report to appear on the leaderboard!
        </p>
        <button
          onClick={() => router.push("/")}
          className="border-2 border-foreground px-8 py-4 bg-foreground text-background hover:bg-background hover:text-foreground transition-all font-bold uppercase tracking-wider rounded-lg"
        >
          Generate Your Report
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="blueprint-card rounded-lg p-4 animate-blueprint-fade" style={{ animationDelay: "50ms" }}>
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-foreground/50"
            strokeWidth={2.5}
          />
          <input
            type="text"
            placeholder="SEARCH BY WALLET ADDRESS..."
            value={searchAddress}
            onChange={(e) => setSearchAddress(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border-2 border-foreground/30 rounded-lg bg-background font-mono text-sm uppercase tracking-wider focus:outline-none focus:border-foreground transition-colors"
          />
        </div>
      </div>

      {rankedEntries.length >= 3 && !searchAddress && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {/* 2nd Place */}
          <div
            className="blueprint-card rounded-lg p-6 text-center animate-blueprint-fade"
            style={{ animationDelay: "100ms" }}
          >
            <div className="relative inline-block mb-4">
              <div className="w-16 h-16 border-4 border-foreground flex items-center justify-center bg-hatch">
                <Medal className="w-10 h-10" strokeWidth={2.5} />
              </div>
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-foreground text-background border-2 border-foreground flex items-center justify-center font-black text-sm rounded-full">
                2
              </div>
            </div>
            <div className="mb-3 font-mono text-sm">
              <UserDisplay address={rankedEntries[1].address} />
            </div>
            <div className="text-4xl font-black mb-1">{rankedEntries[1].score}</div>
            <div className="text-xs font-mono uppercase tracking-wider opacity-70">
              {getScoreLabel(rankedEntries[1].score)}
            </div>
          </div>

          {/* 1st Place */}
          <div
            className="blueprint-card rounded-lg p-6 text-center border-4 border-foreground animate-blueprint-fade"
            style={{ animationDelay: "150ms" }}
          >
            <div className="relative inline-block mb-4">
              <div className="w-20 h-20 border-4 border-foreground flex items-center justify-center bg-crosshatch">
                <Trophy className="w-12 h-12" strokeWidth={2.5} />
              </div>
              <div className="absolute -top-3 -right-3 w-8 h-8 bg-foreground text-background border-2 border-foreground flex items-center justify-center font-black text-lg rounded-full">
                1
              </div>
            </div>
            <div className="mb-3 font-mono text-sm font-bold">
              <UserDisplay address={rankedEntries[0].address} />
            </div>
            <div className="text-5xl font-black mb-1">{rankedEntries[0].score}</div>
            <div className="text-xs font-mono uppercase tracking-wider opacity-70">
              {getScoreLabel(rankedEntries[0].score)}
            </div>
          </div>

          {/* 3rd Place */}
          <div
            className="blueprint-card rounded-lg p-6 text-center animate-blueprint-fade"
            style={{ animationDelay: "200ms" }}
          >
            <div className="relative inline-block mb-4">
              <div className="w-16 h-16 border-4 border-foreground flex items-center justify-center bg-hatch">
                <Award className="w-10 h-10" strokeWidth={2.5} />
              </div>
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-foreground text-background border-2 border-foreground flex items-center justify-center font-black text-sm rounded-full">
                3
              </div>
            </div>
            <div className="mb-3 font-mono text-sm">
              <UserDisplay address={rankedEntries[2].address} />
            </div>
            <div className="text-4xl font-black mb-1">{rankedEntries[2].score}</div>
            <div className="text-xs font-mono uppercase tracking-wider opacity-70">
              {getScoreLabel(rankedEntries[2].score)}
            </div>
          </div>
        </div>
      )}

      <div
        className="blueprint-card rounded-lg overflow-hidden animate-blueprint-fade"
        style={{ animationDelay: "250ms" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b-2 border-foreground bg-foreground/10">
              <tr className="text-left">
                <th className="p-4 font-black uppercase tracking-wider text-sm">Rank</th>
                <th className="p-4 font-black uppercase tracking-wider text-sm">User</th>
                <th className="p-4 font-black uppercase tracking-wider text-sm">Score</th>
                <th className="p-4 font-black uppercase tracking-wider text-sm">Level</th>
              </tr>
            </thead>
            <tbody>
              {rankedEntries.map((entry, index) => (
                <tr
                  key={entry.address}
                  className="border-b border-foreground/30 last:border-b-0 hover:bg-hatch/30 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-2 font-bold">
                      {entry.rank <= 3 ? (
                        getRankIcon(entry.rank)
                      ) : (
                        <span className="text-xl font-black opacity-70">#{entry.rank}</span>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-mono text-sm">
                      <UserDisplay address={entry.address} />
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-2xl font-black">{entry.score}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-mono uppercase tracking-wider opacity-70">
                      {getScoreLabel(entry.score)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rankedEntries.length === 0 && searchAddress && (
        <div className="blueprint-card rounded-lg p-8 text-center">
          <p className="font-mono text-sm opacity-70">No results found for "{searchAddress}"</p>
        </div>
      )}
    </div>
  )
}
