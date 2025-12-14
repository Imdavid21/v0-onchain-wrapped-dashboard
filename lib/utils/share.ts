import type { WrappedData } from "@/types/onchain-wrapped"
import html2canvas from "html2canvas"

/**
 * Converts oklch() CSS color values to hex colors that html2canvas can parse
 */
function convertOklchToHex(colorValue: string): string {
  console.log("[v0] Converting color:", colorValue)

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
    // Add normalized versions without spaces
    "oklch(10 0)": "#ffffff",
    "oklch(0.1450 0)": "#252525",
    "oklch(0.9850 0)": "#fafafa",
  }

  const normalized = colorValue.trim()
  if (colorMap[normalized]) {
    console.log("[v0] Mapped color to:", colorMap[normalized])
    return colorMap[normalized]
  }

  if (normalized.startsWith("oklch")) {
    const match = normalized.match(/oklch$$([\d.]+)\s+[\d.]+\s+[\d.]+$$/)
    if (match) {
      const lightness = Number.parseFloat(match[1])
      // Convert lightness (0-1) to RGB grayscale (0-255)
      const value = Math.round(lightness * 255)
      const hex = `#${value.toString(16).padStart(2, "0").repeat(3)}`
      console.log("[v0] Converted oklch lightness to hex:", hex)
      return hex
    }
  }

  console.log("[v0] Using original color value:", colorValue)
  return colorValue
}

/**
 * Recursively converts all oklch() colors in an element and its children to hex
 */
function convertColorsInElement(element: HTMLElement) {
  // console.log("[v0] Converting colors in element:", element.tagName)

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
    if (value && (value.includes("oklch") || value.startsWith("var(--"))) {
      // For vars, we let the style injection handle it, but for direct values we try to convert
      if (value.includes("oklch")) {
        const converted = convertOklchToHex(value)
        ;(element.style as any)[prop] = converted
        // console.log(`[v0] Converted ${prop}:`, value, "->", converted)
      }
    }
  })

  // Handle specific SVG attributes that might not be picked up by style
  if (element.tagName.toLowerCase() === "svg" || element.tagName.toLowerCase() === "path") {
    const fill = element.getAttribute("fill")
    if (fill && fill.includes("oklch")) {
      element.setAttribute("fill", convertOklchToHex(fill))
    }
    const stroke = element.getAttribute("stroke")
    if (stroke && stroke.includes("oklch")) {
      element.setAttribute("stroke", convertOklchToHex(stroke))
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
  console.log("[v0] Generating wrapped card image as", format.toUpperCase())

  // Capture all CSS variables from the document root and body
  // We need to polyfill them because html2canvas has trouble with oklch in variables inside gradients
  const cssVariables: Record<string, string> = {}
  const rootStyle = window.getComputedStyle(document.documentElement)
  const bodyStyle = window.getComputedStyle(document.body)

  // Helper to extract vars
  const extractVars = (style: CSSStyleDeclaration) => {
    // iterating over length is checking set properties, but vars might be inherited or defined in sheets
    // A better way is to iterate known variables if we had a list, or just check the ones we suspect.
    // Since we can't easily iterate all defined variables in CSSOM without traversing rules,
    // we will rely on the ones we know exist in globals.css based on our list.
    // OR: we can iterate specific expected variables for this project.
    // Given the difficulty of enumerating ALL vars, let's grab the styles directly from the relevant classes if possible,
    // or better yet, polyfill the critical colors we successfully identitifed in globals.css

    // A more robust approach for this specific issue:
    // 1. Get the computed values of the variables we use in gradients/backgrounds.
    const knownVars = [
      "--background",
      "--foreground",
      "--card",
      "--card-foreground",
      "--popover",
      "--popover-foreground",
      "--primary",
      "--primary-foreground",
      "--secondary",
      "--secondary-foreground",
      "--muted",
      "--muted-foreground",
      "--accent",
      "--accent-foreground",
      "--destructive",
      "--destructive-foreground",
      "--border",
      "--input",
      "--ring",
      "--chart-1",
      "--chart-2",
      "--chart-3",
      "--chart-4",
      "--chart-5",
    ]

    knownVars.forEach((v) => {
      const val = style.getPropertyValue(v).trim()
      if (val) cssVariables[v] = val
    })
  }

  extractVars(rootStyle)
  extractVars(bodyStyle)

  // Convert any OKLCH variables to hex
  Object.keys(cssVariables).forEach((key) => {
    const val = cssVariables[key]
    if (val.includes("oklch")) {
      cssVariables[key] = convertOklchToHex(val)
      console.log(`[v0] Polyfilled var ${key}: ${val} -> ${cssVariables[key]}`)
    }
  })

  const clone = cardElement.cloneNode(true) as HTMLElement
  clone.style.position = "fixed" // Fixed prevents scroll interference
  clone.style.left = "-9999px"
  clone.style.top = "0"
  clone.style.width = cardElement.offsetWidth + "px"
  clone.style.height = cardElement.offsetHeight + "px"

  // Inject the polyfilled variables directly into the clone's style
  Object.entries(cssVariables).forEach(([key, value]) => {
    clone.style.setProperty(key, value)
  })

  // Explicitly set background if it's transparent or using variables that might fail
  if (!clone.style.background && !clone.style.backgroundColor) {
    clone.style.backgroundColor = cssVariables["--background"] || "#f9f8f4"
  }

  document.body.appendChild(clone)

  try {
    console.log("[v0] Converting oklch colors to hex...")
    convertColorsInElement(clone)

    console.log("[v0] Capturing with html2canvas...")
    const canvas = await html2canvas(clone, {
      scale: 2, // High quality 2x resolution
      backgroundColor: cssVariables["--background"] || "#f9f8f4",
      logging: false,
      useCORS: true,
      allowTaint: true,
      imageTimeout: 10000,
    })

    console.log("[v0] Canvas created, converting to blob...")
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            console.log("[v0] Blob created successfully, size:", blob.size)
            resolve(blob)
          } else {
            reject(new Error("Failed to generate image blob"))
          }
        },
        format === "png" ? "image/png" : "image/jpeg",
        format === "jpg" ? 0.95 : undefined, // Quality only applies to JPEG
      )
    })
  } catch (error) {
    console.error("[v0] Error in generateWrappedCardImage:", error)
    throw error
  } finally {
    document.body.removeChild(clone)
    console.log("[v0] Cleaned up clone element")
  }
}

/**
 * Downloads the wrapped card as a high-quality image
 */
export async function downloadWrappedCard(address?: string, format: "jpg" | "png" = "jpg") {
  try {
    console.log("[v0] Starting card download as", format.toUpperCase())

    const cardElement = document.querySelector("[data-wrapped-card]") as HTMLElement
    if (!cardElement) {
      console.error("[v0] Wrapped card element not found - missing data-wrapped-card attribute")
      throw new Error("Wrapped card element not found. Please refresh the page and try again.")
    }

    console.log("[v0] Card element found:", cardElement)
    console.log("[v0] Card dimensions:", cardElement.offsetWidth, "x", cardElement.offsetHeight)

    const blob = await generateWrappedCardImage(cardElement, format)

    console.log("[v0] Image generated, initiating download...")

    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `onchain-wrapped-2025-${address?.slice(0, 8) || "card"}.${format}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    console.log("[v0] Download complete!")
  } catch (error) {
    console.error("[v0] Error downloading card:", error)
    throw new Error("Failed to download card. Please try again.")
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
