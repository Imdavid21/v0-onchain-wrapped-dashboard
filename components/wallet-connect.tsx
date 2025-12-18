"use client"

import type React from "react"
import type { ReactNode } from "react"
import { useState, useEffect } from "react"
import { useAccount, useDisconnect } from "wagmi"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LogOut, Loader2, Trophy } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface WalletConnectProps {
  children: ReactNode
  onManualAddress?: (address: string) => void
}

export function WalletConnect({ children, onManualAddress }: WalletConnectProps) {
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const [manualAddress, setManualAddress] = useState("")
  const [hasSubmittedManualAddress, setHasSubmittedManualAddress] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null)
  const [isResolvingENS, setIsResolvingENS] = useState(false)
  const [ensError, setEnsError] = useState<string | null>(null)

  const trimmedAddress = manualAddress.trim()
  const isENSName = trimmedAddress.length > 0 && trimmedAddress.endsWith(".eth")

  useEffect(() => {
    if (!isENSName) {
      setResolvedAddress(null)
      setEnsError(null)
      return
    }

    const resolveENS = async () => {
      setIsResolvingENS(true)
      setEnsError(null)

      try {
        const response = await fetch(`/api/ens/resolve?name=${encodeURIComponent(trimmedAddress)}`)

        if (!response.ok) {
          const error = await response.json()
          setEnsError(error.error || "ENS name not found")
          setResolvedAddress(null)
        } else {
          const data = await response.json()
          setResolvedAddress(data.address)
          setEnsError(null)
          console.log("[v0] ENS resolved:", trimmedAddress, "->", data.address)
        }
      } catch (error) {
        console.error("[v0] ENS resolution failed:", error)
        setEnsError("Failed to resolve ENS name")
        setResolvedAddress(null)
      } finally {
        setIsResolvingENS(false)
      }
    }

    // Debounce ENS resolution
    const timer = setTimeout(resolveENS, 500)
    return () => clearTimeout(timer)
  }, [isENSName, trimmedAddress])

  console.log("[v0] ENS Name resolution:", {
    input: trimmedAddress,
    isENSName,
    resolvedAddress,
    isLoading: isResolvingENS,
    error: ensError,
  })

  const handleManualAddressSubmit = async () => {
    if (!trimmedAddress || isSubmitting) return

    const addressToSubmit = isENSName && resolvedAddress ? resolvedAddress : trimmedAddress

    console.log("[v0] Submitting address:", addressToSubmit)

    if (addressToSubmit && onManualAddress) {
      setIsAnimating(true)
      setIsSubmitting(true)
      setHasSubmittedManualAddress(true)
      onManualAddress(addressToSubmit)
      setTimeout(() => {
        setIsSubmitting(false)
        setIsAnimating(false)
      }, 2000)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleManualAddressSubmit()
    }
  }

  if (!isConnected && !hasSubmittedManualAddress) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
        <div className="hidden sm:block absolute top-4 left-4 sm:top-8 sm:left-8 z-50">
          <Link href="/leaderboard">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 h-9 sm:h-10 px-3 sm:px-4 border border-foreground/20 bg-background/50 hover:bg-foreground hover:text-background transition-all font-mono rounded-lg text-xs sm:text-sm uppercase tracking-wide"
            >
              <Trophy className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Leaderboard</span>
            </Button>
          </Link>
        </div>

        <div
          className="absolute inset-0 opacity-[0.04] animate-pulse"
          style={{
            backgroundImage: `
            linear-gradient(to right, var(--foreground) 1px, transparent 1px),
            linear-gradient(to bottom, var(--foreground) 1px, transparent 1px)
          `,
            backgroundSize: "48px 48px",
            animationDuration: "4s",
          }}
        />
        <div
          className="absolute top-4 left-4 sm:top-8 sm:left-8 w-12 h-12 sm:w-16 sm:h-16 border-l-2 border-t-2 border-foreground/20 animate-pulse"
          style={{ animationDuration: "3s" }}
        />
        <div
          className="absolute top-4 right-4 sm:top-8 sm:right-8 w-12 h-12 sm:w-16 sm:h-16 border-r-2 border-t-2 border-foreground/20 animate-pulse"
          style={{ animationDuration: "3s", animationDelay: "0.5s" }}
        />
        <div
          className="absolute bottom-4 left-4 sm:bottom-8 sm:left-8 w-12 h-12 sm:w-16 sm:h-16 border-l-2 border-b-2 border-foreground/20 animate-pulse"
          style={{ animationDuration: "3s", animationDelay: "1s" }}
        />
        <div
          className="absolute bottom-4 right-4 sm:bottom-8 sm:right-8 w-12 h-12 sm:w-16 sm:h-16 border-r-2 border-b-2 border-foreground/20 animate-pulse"
          style={{ animationDuration: "3s", animationDelay: "1.5s" }}
        />

        <div className="relative z-10 w-full max-w-2xl animate-blueprint-fade">
          <div className="space-y-8 sm:space-y-10">
            <div className="text-center space-y-6 sm:space-y-8">
              <div className="space-y-4 sm:space-y-5">
                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter text-foreground uppercase leading-none">
                  <span
                    className="inline-block animate-blueprint-fade tracking-wide"
                    style={{ animationDelay: "0.1s" }}
                  >
                    2025 Onchain
                  </span>
                  <br />
                  <span
                    className="inline-block text-outlined-hatched animate-blueprint-fade"
                    style={{ animationDelay: "0.2s" }}
                  >
                    WRAPPED
                  </span>
                </h1>
              </div>

              <div className="animate-blueprint-fade" style={{ animationDelay: "0.35s" }}>
                <div className="text-center mb-2 sm:mb-3">
                  <p className="text-[10px] sm:text-xs text-foreground/50 font-mono uppercase tracking-wider">
                    Supported Chains
                  </p>
                </div>

                <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 max-w-3xl mx-auto px-4 mb-4 sm:mb-5">
                  {/* Ethereum */}
                  <div className="group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-lg border border-foreground/5 bg-background/30 backdrop-blur hover:border-foreground/20 hover:bg-background/50 hover:scale-105 transition-all duration-300">
                    <div className="relative w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-110">
                      <Image
                        src="/images/eth-diamond-purple.png"
                        alt="Ethereum"
                        width={32}
                        height={32}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-mono text-foreground/60 uppercase tracking-wider">
                      ETH
                    </span>
                  </div>

                  {/* Base */}
                  <div className="group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-lg border border-foreground/5 bg-background/30 backdrop-blur hover:border-foreground/20 hover:bg-background/50 hover:scale-105 transition-all duration-300">
                    <div className="relative w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-110">
                      <svg
                        viewBox="0 0 111 111"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-full h-full"
                      >
                        <rect width="111" height="111" rx="22" fill="#0052FF" />
                      </svg>
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-mono text-foreground/60 uppercase tracking-wider">
                      Base
                    </span>
                  </div>

                  {/* Polygon */}
                  <div className="group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-lg border border-foreground/5 bg-background/30 backdrop-blur hover:border-foreground/20 hover:bg-background/50 hover:scale-105 transition-all duration-300">
                    <div className="relative w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-110">
                      <Image
                        src="/images/polygon-logo-new.png"
                        alt="Polygon"
                        width={32}
                        height={32}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-mono text-foreground/60 uppercase tracking-wider">
                      Polygon
                    </span>
                  </div>

                  {/* Arbitrum */}
                  <div className="group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-lg border border-foreground/5 bg-background/30 backdrop-blur hover:border-foreground/20 hover:bg-background/50 hover:scale-105 transition-all duration-300">
                    <div className="relative w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-110">
                      <Image
                        src="/images/arbitrum-logo.png"
                        alt="Arbitrum"
                        width={32}
                        height={32}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-mono text-foreground/60 uppercase tracking-wider">
                      Arbitrum
                    </span>
                  </div>

                  {/* HyperEVM */}
                  <div className="group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-lg border border-foreground/5 bg-background/30 backdrop-blur hover:border-foreground/20 hover:bg-background/50 hover:scale-105 transition-all duration-300">
                    <div className="relative w-6 h-6 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-110">
                      <Image
                        src="/images/hyperevm-logo.png"
                        alt="HyperEVM"
                        width={32}
                        height={32}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-mono text-foreground/60 uppercase tracking-wider">
                      HyperEVM
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="bg-background/80 backdrop-blur-sm border-2 border-foreground rounded-2xl p-6 sm:p-8 md:p-10 relative shadow-[6px_6px_0_0_rgba(0,71,187,0.12)] transition-shadow hover:shadow-[8px_8px_0_0_rgba(0,71,187,0.18)] animate-blueprint-fade"
                style={{ animationDelay: "0.4s" }}
              >
                <div className="absolute top-2 left-2 w-4 h-4 border-l-2 border-t-2 border-foreground/30 transition-opacity group-hover:opacity-100" />
                <div className="absolute top-2 right-2 w-4 h-4 border-r-2 border-t-2 border-foreground/30 transition-opacity group-hover:opacity-100" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-l-2 border-b-2 border-foreground/30 transition-opacity group-hover:opacity-100" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-r-2 border-b-2 border-foreground/30 transition-opacity group-hover:opacity-100" />

                <div className="space-y-5 sm:space-y-6">
                  <div className="relative group">
                    <Input
                      type="text"
                      placeholder="0x... or username.eth"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="h-12 sm:h-14 font-mono text-sm sm:text-base border-2 border-foreground/20 rounded-xl focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-foreground bg-background/50 backdrop-blur uppercase placeholder:text-foreground/20 placeholder:lowercase transition-all duration-300"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300">
                      {isResolvingENS ? (
                        <Loader2 className="w-4 h-4 animate-spin text-foreground" />
                      ) : (
                        <div className="w-2 h-2 bg-foreground rounded-full animate-pulse" />
                      )}
                    </div>
                  </div>

                  {isENSName && resolvedAddress && (
                    <div className="px-4 py-2 bg-foreground/5 border border-foreground/10 rounded-lg">
                      <p className="text-xs font-mono text-foreground/60 mb-1">Resolves to:</p>
                      <p className="text-sm font-mono text-foreground break-all overflow-wrap-anywhere">
                        {resolvedAddress}
                      </p>
                    </div>
                  )}

                  {isENSName && !isResolvingENS && ensError && manualAddress.length > 3 && (
                    <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <p className="text-xs font-mono text-red-500">{ensError}</p>
                    </div>
                  )}

                  <Button
                    onClick={handleManualAddressSubmit}
                    size="lg"
                    disabled={!trimmedAddress || isSubmitting || isResolvingENS || (isENSName && !resolvedAddress)}
                    className="w-full h-12 sm:h-14 text-base sm:text-lg font-black uppercase bg-foreground hover:bg-foreground/90 text-background border-2 border-foreground rounded-xl transition-all duration-300 shadow-[3px_3px_0_0_rgba(0,71,187,0.2)] hover:shadow-[5px_5px_0_0_rgba(0,71,187,0.3)] hover:translate-x-[-2px] hover:translate-y-[-2px] active:shadow-[1px_1px_0_0_rgba(0,71,187,0.2)] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[3px_3px_0_0_rgba(0,71,187,0.2)] relative overflow-hidden group"
                  >
                    {isAnimating && (
                      <div
                        className="absolute inset-0 bg-background/20 animate-ping"
                        style={{ animationDuration: "0.6s" }}
                      />
                    )}

                    <span className="relative z-10 flex items-center gap-2">
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                          Processing...
                        </>
                      ) : isResolvingENS ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Resolving Name...
                        </>
                      ) : (
                        "Generate Wrapped"
                      )}
                    </span>
                    <div className="absolute inset-0 bg-background/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  </Button>

                  <p className="text-center text-xs text-foreground/70 font-mono uppercase tracking-wider font-semibold">
                    Enter an EVM wallet address.
                  </p>
                </div>
              </div>

              <div className="text-center animate-blueprint-fade mt-5 sm:mt-6" style={{ animationDelay: "0.5s" }}>
                <div className="inline-flex items-center gap-2 px-4 py-2 border border-foreground/10 rounded-full">
                  <div
                    className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-pulse"
                    style={{ animationDuration: "2s" }}
                  />
                  <a
                    href="https://x.com/ninja_writer21"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-foreground/70 hover:text-foreground/90 font-mono uppercase tracking-widest transition-colors font-semibold"
                  >
                    Made with &lt;3 by Uddalak
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 p-3 sm:p-4 bg-background/80 backdrop-blur-md border-b border-foreground/10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link href="/leaderboard" className="hidden sm:block">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 h-9 sm:h-10 px-3 sm:px-4 border border-foreground/20 bg-background/50 hover:bg-foreground hover:text-background transition-all font-mono rounded-lg text-xs sm:text-sm uppercase tracking-wide"
            >
              <Trophy className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Leaderboard</span>
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => {
                if (isConnected) {
                  disconnect()
                }
                setHasSubmittedManualAddress(false)
                setManualAddress("")
              }}
              variant="outline"
              size="sm"
              className="gap-2 h-9 sm:h-10 px-3 sm:px-4 border border-foreground/20 bg-background/50 hover:bg-foreground hover:text-background transition-all font-mono rounded-lg text-xs sm:text-sm uppercase tracking-wide"
            >
              <LogOut className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          </div>
        </div>
      </header>
      <div className="pt-16 sm:pt-20">{children}</div>
    </>
  )
}
