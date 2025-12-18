"use client"

import { useAccount } from "wagmi"
import { useWrappedData } from "@/lib/hooks/use-wrapped-data"
import { SummaryCard } from "@/components/dashboard/summary-card"
import { TimelineCard } from "@/components/dashboard/timeline-card"
import { FooterCard } from "@/components/dashboard/footer-card"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { useName } from "@coinbase/onchainkit/identity"
import { base } from "viem/chains"
import { PokemonCard } from "@/components/dashboard/pokemon-card"

interface WrappedDashboardProps {
  manualAddress?: string
}

export function WrappedDashboard({ manualAddress }: WrappedDashboardProps) {
  const { address: connectedAddress } = useAccount()
  const address = manualAddress || connectedAddress

  const [loadingStartTime, setLoadingStartTime] = useState<number | null>(null)
  const [progressPercent, setProgressPercent] = useState(0)
  const [currentStep, setCurrentStep] = useState("Initializing...")
  const [currentChain, setCurrentChain] = useState<string>("")

  const { data: wrappedData, isLoading, error, refetch } = useWrappedData(address)

  const { data: basename } = useName({
    address: address as `0x${string}`,
    chain: base,
  })

  useEffect(() => {
    if (isLoading && !loadingStartTime) {
      setLoadingStartTime(Date.now())
      setProgressPercent(0)
      setCurrentStep("Initializing multi-chain fetch...")
      setCurrentChain("")
    }
  }, [isLoading, loadingStartTime])

  useEffect(() => {
    if (!isLoading || !loadingStartTime) return

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - loadingStartTime) / 1000)

      let estimatedProgress = 0
      let stepMessage = ""
      let chainName = ""

      if (elapsed < 40) {
        const chainIndex = Math.floor(elapsed / 8)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = (elapsed / 40) * 33
        stepMessage = "Fetching transactions"
      } else if (elapsed < 65) {
        const chainIndex = Math.floor((elapsed - 40) / 5)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = 33 + ((elapsed - 40) / 25) * 22
        stepMessage = "Fetching token balances"
      } else if (elapsed < 105) {
        const chainIndex = Math.floor((elapsed - 65) / 8)
        const chains = ["Ethereum", "Base", "Polygon", "Arbitrum", "HyperEVM"]
        chainName = chains[Math.min(chainIndex, chains.length - 1)]
        estimatedProgress = 55 + ((elapsed - 65) / 40) * 33
        stepMessage = "Fetching token transfers"
      } else {
        estimatedProgress = 88 + Math.min(12, (elapsed - 105) * 0.5)
        stepMessage = "Computing multi-chain analytics"
        chainName = ""
      }

      setProgressPercent(Math.min(99, estimatedProgress))
      setCurrentStep(stepMessage)
      setCurrentChain(chainName)
    }, 500)

    return () => clearInterval(interval)
  }, [isLoading, loadingStartTime])

  useEffect(() => {
    if (wrappedData && !isLoading) {
      setProgressPercent(100)
      setCurrentStep("Complete!")
      setCurrentChain("")
    }
  }, [wrappedData, isLoading])

  const showCards = true

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/20">
        <div className="text-center space-y-8 max-w-md">
          <div className="relative inline-flex mx-auto">
            <div className="w-48 h-64 border-4 border-foreground/20 rounded-3xl relative overflow-hidden bg-background/50 backdrop-blur">
              <div
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-primary/20 via-primary/10 to-transparent transition-all duration-300 ease-out"
                style={{ height: `${progressPercent}%` }}
              />

              <div
                className="absolute inset-0 opacity-[0.15]"
                style={{
                  backgroundImage: `
                  repeating-linear-gradient(0deg, transparent, transparent 3px, currentColor 3px, currentColor 4px),
                  repeating-linear-gradient(90deg, transparent, transparent 3px, currentColor 3px, currentColor 4px)
                `,
                  backgroundSize: "8px 8px",
                }}
              />

              <div className="absolute inset-4 flex flex-col justify-end gap-0.5 overflow-hidden">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 bg-foreground/10 animate-pulse"
                    style={{
                      width: `${30 + Math.random() * 70}%`,
                      animationDelay: `${i * 100}ms`,
                      animationDuration: "1.5s",
                    }}
                  />
                ))}
              </div>

              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="relative">
                  <div className="flex items-center justify-center">
                    <span className="text-xl font-bold font-mono tabular-nums">{Math.floor(progressPercent)}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-black uppercase tracking-tight font-mono">{currentStep}</h2>
            {currentChain && (
              <p className="text-base font-bold text-primary font-mono flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                {currentChain}
              </p>
            )}

            <div className="w-full max-w-xs mx-auto">
              <div className="h-3 border-2 border-foreground/30 overflow-hidden bg-background relative">
                <div
                  className="h-full bg-primary transition-all duration-300 ease-out relative"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundImage:
                      "repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(255,255,255,0.1) 4px, rgba(255,255,255,0.1) 8px)",
                  }}
                />
              </div>
            </div>

            <p className="text-xs font-mono text-muted-foreground/80 leading-relaxed mt-4">
              ETH • BASE • POLYGON • ARB • HYPEREVM
            </p>

            <p className="text-xs font-mono text-muted-foreground/70 mt-4 px-4 leading-relaxed">
              Data may be inaccurate due to reliance on multiple APIs, but the card looks based AF.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (error && !wrappedData) {
    const errorMessage = error?.message || "FAILED TO FETCH WRAPPED DATA"
    const isConfigError = errorMessage.includes("Configuration Error") || errorMessage.includes("ETHERSCAN_API_KEY")
    const isNetworkError =
      errorMessage.includes("fetch") || errorMessage.includes("network") || errorMessage.includes("timeout")
    const isServerError = errorMessage.includes("500") || errorMessage.includes("initialization")

    return (
      <div className="min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-md mx-auto">
            <PokemonCard key={address} data={null} address={address} />
          </div>

          {/* Error message */}
          <div className="flex items-center justify-center p-4">
            <div className="blueprint-card p-10 text-center space-y-6 max-w-xl animate-blueprint-fade">
              <div className="w-20 h-20 mx-auto border-4 border-foreground flex items-center justify-center bg-crosshatch opacity-20">
                <span className="text-4xl font-bold">!</span>
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold uppercase tracking-wide">
                  {isConfigError ? "⚙️ CONFIGURATION ERROR" : "DATA UNAVAILABLE"}
                </p>
                {isConfigError ? (
                  <div className="space-y-4 text-left">
                    <p className="text-sm font-mono uppercase tracking-wider opacity-90 bg-destructive/10 p-4 rounded-lg border border-destructive/20">
                      Missing API Key: ETHERSCAN_API_KEY
                    </p>
                    <div className="text-xs font-mono space-y-2 text-muted-foreground">
                      <p className="font-bold text-foreground">To fix this issue:</p>
                      <ol className="list-decimal list-inside space-y-1 pl-2">
                        <li>Go to your Vercel project dashboard</li>
                        <li>Navigate to Settings → Environment Variables</li>
                        <li>
                          Add a new variable: <code className="bg-muted px-1 py-0.5 rounded">ETHERSCAN_API_KEY</code>
                        </li>
                        <li>
                          Get your API key from{" "}
                          <a
                            href="https://etherscan.io/myapikey"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            etherscan.io/myapikey
                          </a>
                        </li>
                        <li>Redeploy your application</li>
                      </ol>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-mono uppercase tracking-wider opacity-70">{errorMessage}</p>
                    {isServerError && (
                      <p className="text-xs font-mono text-muted-foreground mt-2">
                        Server configuration issue. Check environment variables and deployment logs.
                      </p>
                    )}
                    {isNetworkError && (
                      <p className="text-xs font-mono text-muted-foreground mt-2">
                        Network error. Check your connection or try again later.
                      </p>
                    )}
                  </>
                )}
              </div>
              {!isConfigError && (
                <Button
                  onClick={() => refetch()}
                  className="mt-6 border-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground uppercase font-bold tracking-wider"
                >
                  RETRY CONNECTION
                </Button>
              )}
              {isConfigError && (
                <div className="text-xs font-mono text-muted-foreground mt-4 p-3 bg-muted/50 rounded-lg">
                  <p>
                    💡 <strong>Local development?</strong> Make sure your <code>.env.local</code> file contains
                    ETHERSCAN_API_KEY
                  </p>
                </div>
              )}
            </div>
          </div>

          <SummaryCard data={null} />
          <TimelineCard data={null} />
          <FooterCard address={address} data={null} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="max-w-md mx-auto">
          <PokemonCard key={address} data={wrappedData} address={address} />
        </div>

        <SummaryCard data={wrappedData} />
        <TimelineCard data={wrappedData} />
        <FooterCard address={address} data={wrappedData} />
      </div>
    </div>
  )
}
