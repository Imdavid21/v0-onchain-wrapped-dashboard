import type { WrappedData } from "@/types/onchain-wrapped"
import html2canvas from "html2canvas"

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
  clone.style.margin = "0"
  clone.style.padding = "0"

  const cardContainer = cardElement.querySelector("[data-card-container]") as HTMLElement
  if (!cardContainer) {
    console.error("[v0] Card container not found")
    throw new Error("Card container structure mismatch")
  }

  const rect = cardContainer.getBoundingClientRect()
  const exactWidth = Math.round(rect.width)
  const exactHeight = Math.round(rect.height)

  console.log("[v0] Card dimensions:", { width: exactWidth, height: exactHeight })

  clone.style.width = `${exactWidth}px`
  clone.style.height = `${exactHeight}px`
  clone.style.maxWidth = "none"
  clone.style.maxHeight = "none"

  const clonedContainer = clone.querySelector("[data-card-container]") as HTMLElement
  if (!clonedContainer) {
    console.error("[v0] Cloned card container not found")
    throw new Error("Card container structure mismatch")
  }

  clonedContainer.style.transform = "none"
  clonedContainer.style.transformStyle = "flat"
  clonedContainer.style.width = `${exactWidth}px`
  clonedContainer.style.height = `${exactHeight}px`

  const backSide = clonedContainer.querySelector('[data-card-side="back"]') as HTMLElement
  const frontSide = clonedContainer.querySelector('[data-card-side="front"]') as HTMLElement

  // Always hide back, always show front
  if (backSide) backSide.style.display = "none"
  if (frontSide) {
    frontSide.style.transform = "none"
    frontSide.style.backfaceVisibility = "visible"
    frontSide.style.position = "relative"
    frontSide.style.display = "block"
  }

  document.body.appendChild(clone)

  try {
    console.log("[v0] Capturing front card with html2canvas...", { width: exactWidth, height: exactHeight })

    const canvas = await html2canvas(clonedContainer, {
      scale: 3, // High quality
      width: exactWidth,
      height: exactHeight,
      backgroundColor: "#f1f5f9", // Match the card background
      logging: false,
      useCORS: true,
      allowTaint: false,
      imageTimeout: 15000,
      windowWidth: exactWidth,
      windowHeight: exactHeight,
      onclone: (clonedDoc) => {
        const clonedElement = clonedDoc.querySelector("[data-pokemon-card]") as HTMLElement
        if (clonedElement) {
          clonedElement.style.cursor = "default"
        }
      },
    })

    console.log("[v0] Canvas dimensions:", { width: canvas.width, height: canvas.height })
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
    `Just got my Base Onchain Wrapped 2025! 🎯\n\n` +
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

/**
 * Captures the entire page as a screenshot
 */
export async function generateFullPageScreenshot(format: "jpg" | "png" = "jpg"): Promise<Blob> {
  console.log("[v0] Starting full page screenshot...")

  // Find the main content container
  const mainContainer = document.querySelector("main") || document.body

  console.log("[v0] Capturing full page with html2canvas...")

  try {
    const canvas = await html2canvas(mainContainer as HTMLElement, {
      scale: 2, // High quality
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
      imageTimeout: 15000,
      windowWidth: mainContainer.scrollWidth,
      windowHeight: mainContainer.scrollHeight,
      scrollY: -window.scrollY,
      scrollX: -window.scrollX,
    })

    console.log("[v0] Canvas dimensions:", { width: canvas.width, height: canvas.height })
    console.log("[v0] Converting canvas to blob...")

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            console.log("[v0] Screenshot generated successfully:", blob.size, "bytes")
            resolve(blob)
          } else {
            reject(new Error("Failed to generate screenshot blob"))
          }
        },
        format === "png" ? "image/png" : "image/jpeg",
        0.95,
      )
    })
  } catch (error) {
    console.error("[v0] Error generating screenshot:", error)
    throw error
  }
}

/**
 * Downloads the full page as a screenshot
 */
export async function downloadFullPageScreenshot(address?: string, format: "jpg" | "png" = "jpg") {
  try {
    console.log("[v0] Initiating full page download...")

    const blob = await generateFullPageScreenshot(format)

    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `base-wrapped-2025-${address?.slice(0, 8) || "screenshot"}.${format}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    console.log("[v0] Download initiated successfully")
    return true
  } catch (error) {
    console.error("[v0] Download failed:", error)
    if (error instanceof Error) {
      throw new Error(`Failed to save image: ${error.message}`)
    }
    throw new Error("Failed to save image. Please try again or contact support.")
  }
}

/**
 * Opens the browser's print dialog to save the page as PDF
 * Displays both front and back cards side by side
 */
export async function printPageAsPDF() {
  console.log("[v0] Opening print dialog for PDF generation with both card sides...")

  try {
    const shareResultsSection = document.querySelector("[data-share-results]") as HTMLElement
    if (shareResultsSection) {
      shareResultsSection.style.display = "none"
    }

    const originalCard = document.querySelector("[data-pokemon-card]") as HTMLElement

    if (!originalCard) {
      console.error("[v0] Card element not found")
      throw new Error("Card element not found")
    }

    const printWrapper = document.createElement("div")
    printWrapper.id = "print-cards-wrapper"
    printWrapper.style.cssText = `
      display: none;
      position: fixed;
      left: 0;
      top: 0;
      width: 100%;
      padding: 2rem;
      background: white;
      z-index: 9999;
    `

    const printContainer = document.createElement("div")
    printContainer.style.cssText = `
      display: flex;
      justify-content: center;
      align-items: flex-start;
      gap: 2rem;
      max-width: 900px;
      margin: 0 auto;
    `

    const frontCardWrapper = document.createElement("div")
    frontCardWrapper.style.cssText = `
      width: 400px;
      aspect-ratio: 2/3;
      position: relative;
    `

    // Clone front side content
    const originalFrontSide = originalCard.querySelector('[data-card-side="front"]') as HTMLElement
    if (originalFrontSide) {
      const frontClone = originalFrontSide.cloneNode(true) as HTMLElement
      frontClone.style.cssText = `
        position: absolute;
        inset: 0;
        transform: none !important;
        backface-visibility: visible !important;
        display: block !important;
      `
      frontCardWrapper.appendChild(frontClone)
    }

    const backCardWrapper = document.createElement("div")
    backCardWrapper.style.cssText = `
      width: 400px;
      aspect-ratio: 2/3;
      position: relative;
    `

    // Clone back side content
    const originalBackSide = originalCard.querySelector('[data-card-side="back"]') as HTMLElement
    if (originalBackSide) {
      const backClone = originalBackSide.cloneNode(true) as HTMLElement
      backClone.style.cssText = `
        position: absolute;
        inset: 0;
        transform: none !important;
        backface-visibility: visible !important;
        display: block !important;
      `
      backCardWrapper.appendChild(backClone)
    }

    printContainer.appendChild(frontCardWrapper)
    printContainer.appendChild(backCardWrapper)
    printWrapper.appendChild(printContainer)
    document.body.appendChild(printWrapper)

    const printStyles = document.createElement("style")
    printStyles.id = "print-styles-temp"
    printStyles.textContent = `
      @media print {
        body > *:not(#print-cards-wrapper) {
          display: none !important;
        }
        #print-cards-wrapper {
          display: block !important;
          position: static !important;
        }
      }
    `
    document.head.appendChild(printStyles)

    // Trigger print dialog
    window.print()

    setTimeout(() => {
      if (shareResultsSection) {
        shareResultsSection.style.display = ""
      }
      printWrapper.remove()
      printStyles.remove()
    }, 100)

    console.log("[v0] Print dialog opened successfully")
    return true
  } catch (error) {
    console.error("[v0] Print dialog error:", error)
    throw new Error("Failed to open print dialog. Please try again.")
  }
}
