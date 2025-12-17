import type React from "react"
import type { Metadata } from "next"
import { Barlow_Condensed, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Providers } from "@/lib/providers/wallet-provider"
import "./globals.css"

const _barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-display",
})

const _jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "2025 Onchain Wrapped | Multi-Chain Activity Summary",
  description:
    "View your 2025 Onchain Wrapped across multiple chains. Track your activity on Ethereum, Base, Polygon, Arbitrum, Katana, and HyperEVM with a unified onchain score.",
  generator: "v0.app",
  metadataBase: new URL("https://basedcard.luno.social"),
  openGraph: {
    title: "2025 Onchain Wrapped | Your Multi-Chain Year",
    description:
      "Your onchain activity across 6 chains, distilled into a single score. See how you used Ethereum, Base, Polygon, Arbitrum, Katana, and HyperEVM in 2025.",
    type: "website",
    url: "https://basedcard.luno.social",
    siteName: "2025 Onchain Wrapped",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "2025 Onchain Wrapped card showing multi-chain wallet activity summary and Onchain Score",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "My 2025 Onchain Wrapped",
    description: "My year across multiple chains. Real activity, real usage, one unified score.",
    images: ["/og-image.jpg"],
  },
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export const viewport = {
  width: "device-width",
  initialScale: 0.85,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${_barlowCondensed.variable} ${_jetbrainsMono.variable} font-display antialiased`}>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  )
}
