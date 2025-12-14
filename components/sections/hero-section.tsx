"use client"

import type { OnchainWrappedData } from "@/types/onchain-wrapped"

interface HeroSectionProps {
  address?: string
  data: OnchainWrappedData
}

export function HeroSection({ address, data }: HeroSectionProps) {
  return (
    <div className="text-center space-y-8 animate-slide-up py-12">
      <div className="space-y-4">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Your 2025 on Base</p>
        {/* </CHANGE> */}
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight">
          Onchain
          <br />
          <span className="text-primary">Wrapped</span>
        </h1>
      </div>

      <div className="py-8">
        <div className="relative w-40 h-40 mx-auto">
          <div className="absolute inset-0 bg-primary/20 rounded-full animate-pulse-glow" />
          <div
            className="absolute inset-2 bg-primary/40 rounded-full animate-pulse-glow"
            style={{ animationDelay: "0.5s" }}
          />
          <div className="absolute inset-4 bg-primary rounded-full flex items-center justify-center">
            <div className="text-2xl font-mono font-bold">
              {address?.slice(0, 4)}
              <br />
              {address?.slice(-4)}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
        Let's explore your journey through the onchain world of 2025
      </p>
      {/* </CHANGE> */}
    </div>
  )
}
