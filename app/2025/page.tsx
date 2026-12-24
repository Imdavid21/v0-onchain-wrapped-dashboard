"use client"

import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { WalletConnect } from "@/components/wallet-connect"
import { WrappedDashboard } from "@/components/wrapped-dashboard"

function HomePageContent() {
  const [manualAddress, setManualAddress] = useState<string>()
  const searchParams = useSearchParams()

  const forceRefresh = searchParams.get("refresh") === "true"

  return (
    <main className="min-h-screen">
      <WalletConnect onManualAddress={setManualAddress}>
        <WrappedDashboard manualAddress={manualAddress} forceRefresh={forceRefresh} />
      </WalletConnect>
    </main>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <HomePageContent />
    </Suspense>
  )
}
