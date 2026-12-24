import { Suspense } from "react"
import type { Metadata } from "next"
import { Inter, Libre_Caslon_Text } from "next/font/google"
import { HlWrapped } from "@/components/hl-wrapped/hl-wrapped"

const inter = Inter({ subsets: ["latin"], weight: ["300", "500", "600", "700"] })
const caslon = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400"] })

export const metadata: Metadata = {
  title: "Hyperliquid Wrapped 2026",
  description:
    "Your 2026 on Hyperliquid, told with a ribbon of your markets that becomes one card. Paste a wallet to see volume, trades, markets and profit from public fills.",
  openGraph: {
    title: "Hyperliquid Wrapped 2026",
    description: "Your year on Hyperliquid: a ribbon of your markets that becomes one card.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Hyperliquid Wrapped 2026",
    description: "Your year on Hyperliquid: a ribbon of your markets that becomes one card.",
  },
}

export default function HomePage() {
  const fonts = { sans: inter.style.fontFamily, serif: caslon.style.fontFamily }
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <HlWrapped fonts={fonts} />
    </Suspense>
  )
}
