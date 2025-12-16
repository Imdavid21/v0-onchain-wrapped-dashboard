import type { WrappedData } from "@/types/onchain-wrapped"
import html2canvas from "html2canvas"

/**
 * Converts oklch() and oklab() CSS color values to hex colors that html2canvas can parse
 */
function convertColorToHex(colorValue: string): string {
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
    "oklab(1 0 0)": "#ffffff",
    "oklab(0.145 0 0)": "#252525",
    "oklab(0.985 0 0)": "#fafafa",
    "oklab(0.205 0 0)": "#343434",
    "oklab(0.97 0 0)": "#f7f7f7",
    "oklab(0.556 0 0)": "#8e8e8e",
    "oklab(0.922 0 0)": "#ebebeb",
    "oklab(0.708 0 0)": "#b5b5b5",
    "oklab(0.269 0 0)": "#454545",
    "oklab(0.439 0 0)": "#707070",
  }

  const normalized = colorValue.trim().replace(/\s+/g, " ")
  if (colorMap[normalized]) {
    return colorMap[normalized]
  }

  const match = normalized.match(/ok(?:lch|lab)$$([\d.]+)\s*,\s*[\d.]+\s*,\s*[\d.]+\s*$$/)
  if (match) {
    const lightness = Number.parseFloat(match[1])
    const value = Math.round(lightness * 255)
    return `#${value.toString(16).padStart(2, "0").repeat(3)}`
  }

  return colorValue
}

/**
 * Recursively converts all oklch/oklab colors in an element and its children to hex
 */
function convertColorsInElement(element: HTMLElement) {
  const computedStyle = window.getComputedStyle(element)

  const propertiesToConvert = [
    "backgroundColor",
    "color",
    "borderColor",
    "borderTopColor",
    "borderRightColor",
    "borderBottomColor",
    "borderLeftColor",
    "fill",
    "stroke",
  ]

  propertiesToConvert.forEach((prop) => {
    const value = computedStyle[prop as any]
    if (value && (value.includes("oklch") || value.includes("oklab"))) {
      const converted = convertColorToHex(value)
      ;(element.style as any)[prop] = converted
    }
  })

  if (element.tagName.toLowerCase() === "svg" || element.tagName.toLowerCase() === "path") {
    const fill = element.getAttribute("fill")
    if (fill && (fill.includes("oklch") || fill.includes("oklab"))) {
      element.setAttribute("fill", convertColorToHex(fill))
    }
    const stroke = element.getAttribute("stroke")
    if (stroke && (stroke.includes("oklch") || stroke.includes("oklab"))) {
      element.setAttribute("stroke", convertColorToHex(stroke))
    }
  }

  Array.from(element.children).forEach((child) => {
    if (child instanceof HTMLElement || child instanceof SVGElement) {
      convertColorsInElement(child as HTMLElement)
    }
  })
}

/**
 * Converts the wrapped card DOM element into a high-quality image
 */
export async function generateWrappedCardImage(cardElement: HTMLElement, format: "jpg" | "png" = "jpg"): Promise<Blob> {
  console.log("[v0] Starting image generation...")

  const clone = cardElement.cloneNode(true) as HTMLElement
  clone.style.position = "fixed"
  clone.style.left = "-9999px"
  clone.style.top = "0"
  clone.style.transform = "none"
  clone.style.perspective = "none"

  const width = 500
  const height = 750
  clone.style.width = `${width}px`
  clone.style.height = `${height}px`
  clone.style.maxWidth = `${width}px`
  clone.style.maxHeight = `${height}px`

  const cardContainer = clone.querySelector('[class*="aspect-[2/3]"]') as HTMLElement
  if (cardContainer) {
    cardContainer.style.transform = "none"
    cardContainer.style.transformStyle = "flat"

    const backSide = cardContainer.querySelector('[data-card-side="back"]') as HTMLElement
    if (backSide) {
      backSide.style.display = "none"
    }

    const frontSide = cardContainer.querySelector('[data-card-side="front"]') as HTMLElement
    if (frontSide) {
      frontSide.style.transform = "none"
      frontSide.style.position = "relative"
    }
  }

  document.body.appendChild(clone)

  try {
    console.log("[v0] Converting colors...")
    convertColorsInElement(clone)

    console.log("[v0] Capturing with html2canvas...")
    const canvas = await html2canvas(clone, {
      scale: 2,
      width: width,
      height: height,
      backgroundColor: "#f9f8f4",
      logging: false,
      useCORS: true,
      allowTaint: true,
      imageTimeout: 15000,
      onclone: (clonedDoc) => {
        const clonedElement = clonedDoc.querySelector("[data-pokemon-card]") as HTMLElement
        if (clonedElement) {
          clonedElement.style.cursor = "default"
        }
      },
    })

    console.log("[v0] Converting canvas to blob...")
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            console.log("[v0] Image generated successfully:", blob.size, "bytes")
            resolve(blob)
          } else {
            reject(new Error("Failed to generate image blob"))
          }
        },
        format === "png" ? "image/png" : "image/jpeg",
        0.95,
      )
    })
  } catch (error) {
    console.error("[v0] Error generating image:", error)
    throw error
  } finally {
    document.body.removeChild(clone)
    console.log("[v0] Cleanup complete")
  }
}

/**
 * Downloads the wrapped card as a high-quality image
 */
export async function downloadWrappedCard(address?: string, format: "jpg" | "png" = "jpg") {
  try {
    console.log("[v0] Initiating download...")

    const cardElement = document.querySelector("[data-pokemon-card]") as HTMLElement
    if (!cardElement) {
      console.error("[v0] Card element not found")
      throw new Error("Card element not found. Please ensure the card is fully loaded.")
    }

    console.log("[v0] Card element found, dimensions:", cardElement.offsetWidth, "x", cardElement.offsetHeight)

    const blob = await generateWrappedCardImage(cardElement, format)

    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `base-wrapped-2025-${address?.slice(0, 8) || "card"}.${format}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    console.log("[v0] Download initiated successfully")
    return true
  } catch (error) {
    console.error("[v0] Download failed:", error)
    if (error instanceof Error) {
      if (error.message.includes("oklab") || error.message.includes("oklch")) {
        throw new Error("Color format issue detected. Please try refreshing the page.")
      }
      throw new Error(`Failed to save image: ${error.message}`)
    }
    throw new Error("Failed to save image. Please try again or contact support.")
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
  const canvas = document.createElement("canvas")
  canvas.width = 1200
  canvas.height = 630

  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not get canvas context")

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, "#1a1a2e")
  gradient.addColorStop(1, "#0f0f1e")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 72px sans-serif"
  ctx.textAlign = "center"
  ctx.fillText("Onchain Wrapped 2025", canvas.width / 2, 120)

  ctx.fillStyle = "#6366f1"
  ctx.font = "bold 120px sans-serif"
  ctx.fillText(data.summary.chainScore.toString(), canvas.width / 2, 300)

  ctx.fillStyle = "#94a3b8"
  ctx.font = "32px sans-serif"
  ctx.fillText("Chain Engagement Score", canvas.width / 2, 360)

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
