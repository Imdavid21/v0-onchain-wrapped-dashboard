import type { WrappedData } from "@/types/onchain-wrapped"
import html2canvas from "html2canvas"

/**
 * Converts oklch() CSS color values to hex colors that html2canvas can parse
 */
function convertOklchToHex(colorValue: string): string {
  // Map of common oklch colors to their hex equivalents based on globals.css
  const colorMap: Record<string, string> = {
    "oklch(1 0 0)": "#ffffff",
    "oklch(0.145 0 0)": "#252525",
    "oklch(0.985 0 0)": "#fafafa",
    "oklch(0.205 0 0)": "#343434",
    "oklch(0.97 0 0)": "#f7f7f7",
    "oklch(0.556 0 0)": "#8e8e8e",
    "oklch(0.922 0 0)": "#ebebeb",
    "oklch(0.708 0 0)": "#b5b5b5",
    "oklch(0.269 0 0)": "#454545",
    "oklch(0.439 0 0)": "#707070",
  }

  return colorMap[colorValue.trim()] || colorValue
}

/**
 * Recursively converts all oklch() colors in an element and its children to hex
 */
function convertColorsInElement(element: HTMLElement) {
  const computedStyle = window.getComputedStyle(element)

  // Convert background colors
  if (computedStyle.backgroundColor && computedStyle.backgroundColor.includes("oklch")) {
    element.style.backgroundColor = convertOklchToHex(computedStyle.backgroundColor)
  }

  // Convert text colors
  if (computedStyle.color && computedStyle.color.includes("oklch")) {
    element.style.color = convertOklchToHex(computedStyle.color)
  }

  // Convert border colors
  if (computedStyle.borderColor && computedStyle.borderColor.includes("oklch")) {
    element.style.borderColor = convertOklchToHex(computedStyle.borderColor)
  }

  // Recursively process children
  Array.from(element.children).forEach((child) => {
    if (child instanceof HTMLElement) {
      convertColorsInElement(child)
    }
  })
}

/**
 * Converts the wrapped card DOM element into a high-quality JPG image
 */
export async function generateWrappedCardImage(cardElement: HTMLElement): Promise<Blob> {
  const clone = cardElement.cloneNode(true) as HTMLElement
  clone.style.position = "absolute"
  clone.style.left = "-9999px"
  clone.style.top = "0"
  document.body.appendChild(clone)

  try {
    // Convert all oklch colors to hex
    convertColorsInElement(clone)

    const canvas = await html2canvas(clone, {
      scale: 2, // High quality 2x resolution
      backgroundColor: "#f9f8f4",
      logging: false,
      useCORS: true,
      allowTaint: true,
      imageTimeout: 0,
    })

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error("Failed to generate image"))
        },
        "image/jpeg",
        0.95, // High quality JPG (95%)
      )
    })
  } finally {
    // Clean up the clone
    document.body.removeChild(clone)
  }
}

/**
 * Downloads the wrapped card as a high-quality JPG image
 */
export async function downloadWrappedCard(address?: string) {
  try {
    console.log("[v0] Starting card download...")

    // Find the wrapped card element
    const cardElement = document.querySelector("[data-wrapped-card]") as HTMLElement
    if (!cardElement) {
      throw new Error("Wrapped card element not found")
    }

    console.log("[v0] Card element found, generating image...")

    // Generate high-quality JPG
    const blob = await generateWrappedCardImage(cardElement)

    console.log("[v0] Image generated, initiating download...")

    // Create download link
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `onchain-wrapped-2025-${address?.slice(0, 8) || "card"}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    console.log("[v0] Download complete!")
  } catch (error) {
    console.error("[v0] Error downloading card:", error)
    throw error
  }
}

/**
 * Generates a shareable deep link for the wrapped card
 */
export function generateDeepLink(address: string): string {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://onchainwrapped.xyz"
  return `${baseUrl}?address=${address}`
}

/**
 * Shares the wrapped card to Twitter/X with image
 */
export async function shareToTwitter(data: WrappedData, address?: string) {
  const shareText =
    `Just got my Base Onchain Wrapped for 2025! 🎯\n\n` +
    `📊 Score: ${data.summary?.chainScore || 0}/100\n` +
    `💰 ${data.transactions?.totalTransactions || 0} transactions\n` +
    `🔥 ${data.summary?.totalDaysActive || 0} active days\n\n` +
    `Get yours too 👇\n` +
    `${generateDeepLink(address || data.walletAddress)}`

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
  window.open(twitterUrl, "_blank", "width=550,height=420")
}

/**
 * Shares the wrapped card to Farcaster with image
 */
export async function shareToFarcaster(data: WrappedData, address?: string) {
  const shareText =
    `Just got my Base Onchain Wrapped for 2025! 🎯\n\n` +
    `Score: ${data.summary?.chainScore || 0}/100 | ` +
    `${data.transactions?.totalTransactions || 0} txs | ` +
    `${data.summary?.totalDaysActive || 0} active days\n\n` +
    `Get yours: ${generateDeepLink(address || data.walletAddress)}`

  const warpcastUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`
  window.open(warpcastUrl, "_blank", "width=550,height=600")
}

/**
 * Shares the wrapped card to Base App
 */
export async function shareToBaseApp(data: WrappedData, address?: string) {
  const shareText =
    `My Base Onchain Wrapped 2025 🎯\n\n` +
    `Chain Score: ${data.summary?.chainScore || 0}/100\n` +
    `${data.transactions?.totalTransactions || 0} transactions on Base\n\n` +
    `${generateDeepLink(address || data.walletAddress)}`

  // Base App deep link (adjust based on actual Base App URL scheme)
  const baseAppUrl = `https://base.org/share?text=${encodeURIComponent(shareText)}`
  window.open(baseAppUrl, "_blank")
}

/**
 * Copies the deep link to clipboard
 */
export async function copyDeepLink(address: string): Promise<boolean> {
  try {
    const deepLink = generateDeepLink(address)
    await navigator.clipboard.writeText(deepLink)
    return true
  } catch (error) {
    console.error("[v0] Error copying link:", error)
    return false
  }
}

export async function generateShareImage(data: WrappedData): Promise<Blob> {
  // Create a canvas for the share image
  const canvas = document.createElement("canvas")
  canvas.width = 1200
  canvas.height = 630

  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not get canvas context")

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, "#1a1a2e")
  gradient.addColorStop(1, "#0f0f1e")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Title
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 72px sans-serif"
  ctx.textAlign = "center"
  ctx.fillText("Onchain Wrapped 2025", canvas.width / 2, 120)

  // Score
  ctx.fillStyle = "#6366f1"
  ctx.font = "bold 120px sans-serif"
  ctx.fillText(data.summary.chainScore.toString(), canvas.width / 2, 300)

  ctx.fillStyle = "#94a3b8"
  ctx.font = "32px sans-serif"
  ctx.fillText("Chain Engagement Score", canvas.width / 2, 360)

  // Stats
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 28px sans-serif"
  ctx.textAlign = "left"

  const stats = [
    `${data.transactions.totalTransactions} Transactions`,
    `${data.tokens.uniqueTokensInteracted} Tokens`,
    `${data.nfts.uniqueCollectionsOwned} NFT Collections`,
    `${data.defi.totalProtocolsUsed} DeFi Protocols`,
  ]

  const startY = 450
  const lineHeight = 50
  stats.forEach((stat, i) => {
    ctx.fillText(`• ${stat}`, 200, startY + i * lineHeight)
  })

  // Footer
  ctx.fillStyle = "#6366f1"
  ctx.font = "24px sans-serif"
  ctx.textAlign = "center"
  ctx.fillText("base.org", canvas.width / 2, 580)

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
    }, "image/png")
  })
}

export async function downloadWrappedPDF(data: WrappedData) {
  // Generate a simple text report
  const report = `
ONCHAIN WRAPPED 2025
===================

Wallet: ${data.walletAddress}
Chain Engagement Score: ${data.summary.chainScore}/100

ACTIVITY SUMMARY
----------------
Total Transactions: ${data.transactions.totalTransactions}
Active Days: ${data.summary.totalDaysActive}
Most Active Day: ${data.summary.mostActiveDayOfWeek}
Most Active Month: ${data.summary.mostActiveMonth}

GAS STATS
---------
Total Gas Spent: ${(Number(data.summary.totalGasSpentETH) / 1e18).toFixed(4)} ETH
Average Gas Price: ${(Number(data.transactions.averageGasPrice) / 1e9).toFixed(2)} Gwei

TOKENS
------
Unique Tokens: ${data.tokens.uniqueTokensInteracted}
Tokens Received: ${data.tokens.totalTokensReceived}
Tokens Sent: ${data.tokens.totalTokensSent}
Favorite Token: ${data.tokens.favoriteToken.symbol}

NFTs
----
Total Minted: ${data.nfts.totalNFTsMinted}
Total Received: ${data.nfts.totalNFTsReceived}
Collections Owned: ${data.nfts.uniqueCollectionsOwned}

DEFI
----
Protocols Used: ${data.defi.totalProtocolsUsed}
Risk Profile: ${data.defi.riskProfile}

SOCIAL
------
Unique Wallets: ${data.social.uniqueWalletsInteractedWith}

MILESTONES
----------
${data.milestones.map((m) => `• ${m.title} (${m.rarity})`).join("\n")}

Generated: ${new Date().toLocaleDateString()}
`

  const blob = new Blob([report], { type: "text/plain" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `onchain-wrapped-2025-${data.walletAddress.slice(0, 8)}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
