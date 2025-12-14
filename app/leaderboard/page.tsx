"use client"

import { Suspense } from "react"
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function LeaderboardPage() {
  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-start justify-between mb-6">
            <div className="space-y-3">
              {/* Base logo + "2025" */}
              

              {/* "LEADERBOARD" title */}
              <h1 className="text-7xl font-black uppercase tracking-wider text-outlined-hatched leading-none">
                Leaderboard
              </h1>

              {/* Subtitle with border */}
              <div className="inline-flex border-2 border-foreground px-4 py-2 bg-foreground/10 rounded-lg">
                <span className="font-mono text-sm font-bold uppercase tracking-wider">
                  Top performers ranked by onchain score
                </span>
              </div>
            </div>

            {/* Back button with blueprint styling */}
            <Link href="/">
              <button className="border-2 border-foreground px-6 py-3 bg-background hover:bg-hatch transition-all font-bold uppercase tracking-wider flex items-center gap-2 rounded-lg">
                <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
                Back
              </button>
            </Link>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="blueprint-card rounded-lg p-12 flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-foreground border-t-transparent"></div>
                <p className="font-mono uppercase tracking-wider text-sm opacity-70">Loading leaderboard...</p>
              </div>
            </div>
          }
        >
          <LeaderboardView />
        </Suspense>
      </div>
    </main>
  )
}
