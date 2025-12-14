"use client"

import { Suspense, useState } from "react"
import { WalletConnect } from "@/components/wallet-connect"
import { WrappedDashboard } from "@/components/wrapped-dashboard"

export default function HomePage() {
  const [manualAddress, setManualAddress] = useState<string>()

  return (
    <main className="min-h-screen">
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
        <WalletConnect onManualAddress={setManualAddress}>
          <WrappedDashboard manualAddress={manualAddress} />
        </WalletConnect>
      </Suspense>
    </main>
  )
}
