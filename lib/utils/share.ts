import type { WrappedData } from "@/types/onchain-wrapped"
import html2canvas from "html2canvas"

/**
 * Converts the wrapped card DOM element into a high-quality image
 */
export async function generateWrappedCardImage(cardElement: HTMLElement, format: "jpg" | "png" = "jpg"): Promise<Blob> {
  console.log("[v0] Starting image generation...")

  const clone = cardElement.cloneNode(true) as HTMLElement
  clone.style.position = "relative"
  clone.style.width = `${cardElement.offsetWidth}px`
  clone.style.height = `${cardElement.offsetHeight}px`
  clone.style.minHeight = `${cardElement.offsetHeight}px`
  clone.style.transform = "none"
  clone.style.inset = "auto"
  clone.style.margin = "0"
  clone.style.backfaceVisibility = "visible"
  clone.style.visibility = "visible"
  clone.style.opacity = "1"
  clone.style.padding = "32px" // p-8 equivalent
  clone.style.borderRadius = "24px" // rounded-3xl equivalent
  clone.style.borderWidth = "4px" // border-4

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

          // FIX 1: Remove "Onchain Wrapped" footer text
          const footerTexts = clonedElement.querySelectorAll("p, span, div")
          footerTexts.forEach((el) => {
            const text = el.textContent?.trim().toLowerCase()
            if (text === "onchain wrapped" || text === "no transactions") {
              ;(el as HTMLElement).style.display = "none"
            }
          })

          // FIX 2: Force SVG Dimensions (Base Logo) and ensure visibility
          const svgs = clonedElement.querySelectorAll("svg")
          svgs.forEach((svg) => {
            if (svg.getAttribute("viewBox") === "0 0 1280 323.84") {
              svg.style.width = "80px"
              svg.style.height = "auto"
              svg.style.display = "block"
              svg.style.visibility = "visible"
              svg.style.opacity = "1"
              // Make sure parent containers are also visible
              let parent = svg.parentElement
              while (parent && parent !== clonedElement) {
                parent.style.visibility = "visible"
                parent.style.opacity = "1"
                parent.style.display = parent.style.display || "block"
                parent = parent.parentElement
              }
            }
          })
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
  const baseUrl = "https://basedcard.luno.social"
  return `${baseUrl}?address=${address}`
}

/**
 * Shares the wrapped card to Twitter/X with image
 */
export async function shareToTwitter(data: WrappedData, address?: string) {
  const shareText =
    `This is my 2025 Onchain Wrapped on Base.\n` +
    `Real onchain activity, distilled into one score.\n\n` +
    `Generate yours: ${generateDeepLink(address || data.walletAddress)}`

  try {
    const cardElement = document.querySelector("[data-pokemon-card]") as HTMLElement
    if (cardElement) {
      console.log("[v0] Generating and downloading front card image for Twitter share...")
      const imageBlob = await generateWrappedCardImage(cardElement, "jpg")
      const file = new File([imageBlob], `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`, { type: "image/jpeg" })

      // Try Web Share API first (works on mobile)
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        console.log("[v0] Using Web Share API with image")
        await navigator.share({
          text: shareText,
          files: [file],
        })
        return
      }

      // For desktop: download the image first, then open Twitter
      console.log("[v0] Downloading image for manual attachment")
      const downloadUrl = URL.createObjectURL(imageBlob)
      const downloadLink = document.createElement("a")
      downloadLink.href = downloadUrl
      downloadLink.download = `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`
      downloadLink.click()
      URL.revokeObjectURL(downloadUrl)

      // Wait a moment for download to start, then open Twitter
      setTimeout(() => {
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
        window.open(twitterUrl, "_blank", "width=550,height=420")
      }, 500)
      return
    }
  } catch (error) {
    console.error("[v0] Failed to generate/download image:", error)
  }

  // Fallback to text-only share
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
  window.open(twitterUrl, "_blank", "width=550,height=420")
}

/**
 * Shares the wrapped card to Farcaster with image
 */
export async function shareToFarcaster(data: WrappedData, address?: string) {
  const shareText =
    `My 2025 Onchain Wrapped on Base is out.\n` +
    `Consistency, activity, and real usage in one card.\n\n` +
    `basedcard.luno.social`

  try {
    const cardElement = document.querySelector("[data-pokemon-card]") as HTMLElement
    if (cardElement) {
      console.log("[v0] Generating and downloading front card image for Farcaster share...")
      const imageBlob = await generateWrappedCardImage(cardElement, "jpg")
      const file = new File([imageBlob], `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`, { type: "image/jpeg" })

      // Try Web Share API first (works on mobile)
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        console.log("[v0] Using Web Share API with image")
        await navigator.share({
          text: shareText,
          files: [file],
        })
        return
      }

      // For desktop: download the image first, then open Farcaster
      console.log("[v0] Downloading image for manual attachment")
      const downloadUrl = URL.createObjectURL(imageBlob)
      const downloadLink = document.createElement("a")
      downloadLink.href = downloadUrl
      downloadLink.download = `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`
      downloadLink.click()
      URL.revokeObjectURL(downloadUrl)

      // Wait a moment for download to start, then open Farcaster
      setTimeout(() => {
        const warpcastUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`
        window.open(warpcastUrl, "_blank", "width=550,height=600")
      }, 500)
      return
    }
  } catch (error) {
    console.error("[v0] Failed to generate/download image:", error)
  }

  // Fallback to text-only share
  const warpcastUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`
  window.open(warpcastUrl, "_blank", "width=550,height=600")
}

/**
 * Shares the wrapped card to Base App with image
 */
export async function shareToBaseApp(data: WrappedData, address?: string) {
  const shareText =
    `I just generated my 2025 Onchain Wrapped on Base.\n\n` +
    `It summarizes how consistently and meaningfully I used the network over the past year, using a single Onchain Score designed to surface real usage patterns.\n\n` +
    `You can generate yours here:\n` +
    `${generateDeepLink(address || data.walletAddress)}`

  try {
    const cardElement = document.querySelector("[data-pokemon-card]") as HTMLElement
    if (cardElement) {
      console.log("[v0] Generating and downloading front card image for Base App share...")
      const imageBlob = await generateWrappedCardImage(cardElement, "jpg")
      const file = new File([imageBlob], `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`, { type: "image/jpeg" })

      // Try Web Share API first (works on mobile)
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        console.log("[v0] Using Web Share API with image")
        await navigator.share({
          text: shareText,
          files: [file],
        })
        return
      }

      // For desktop: download the image first, then open Base App
      console.log("[v0] Downloading image for manual attachment")
      const downloadUrl = URL.createObjectURL(imageBlob)
      const downloadLink = document.createElement("a")
      downloadLink.href = downloadUrl
      downloadLink.download = `base-wrapped-2025-${address?.slice(0, 8)}-front.jpg`
      downloadLink.click()
      URL.revokeObjectURL(downloadUrl)

      // Wait a moment for download to start, then open Base App
      setTimeout(() => {
        const baseAppUrl = `https://base.org/share?text=${encodeURIComponent(shareText)}`
        window.open(baseAppUrl, "_blank")
      }, 500)
      return
    }
  } catch (error) {
    console.error("[v0] Failed to generate/download image:", error)
  }

  // Fallback to text-only share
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
 * Displays both front and back cards side by side with consistent dimensions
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

    const originalContainer = originalCard.querySelector("[data-card-container]") as HTMLElement
    if (!originalContainer) {
      throw new Error("Card container not found")
    }

    const cardRect = originalContainer.getBoundingClientRect()
    const cardWidth = Math.round(cardRect.width)
    const cardHeight = Math.round(cardRect.height)

    console.log("[v0] Card dimensions:", { width: cardWidth, height: cardHeight })

    const printWrapper = document.createElement("div")
    printWrapper.id = "print-cards-wrapper"
    printWrapper.style.cssText = `
      display: none;
      position: fixed;
      left: 0;
      top: 0;
      width: 100%;
      height: 100%;
      background: white;
      z-index: 9999;
      padding: 2rem;
      box-sizing: border-box;
    `

    const printContainer = document.createElement("div")
    printContainer.style.cssText = `
      display: flex;
      justify-content: center;
      align-items: flex-start;
      gap: 2rem;
      max-width: 1400px;
      margin: 0 auto;
      padding-top: 2rem;
    `

    const originalFrontSide = originalCard.querySelector('[data-card-side="front"]') as HTMLElement
    const frontCardWrapper = document.createElement("div")
    frontCardWrapper.style.cssText = `
      width: ${cardWidth}px;
      height: ${cardHeight}px;
      min-height: ${cardHeight}px;
      max-height: ${cardHeight}px;
      position: relative;
      flex-shrink: 0;
      overflow: visible;
      border-radius: 1.5rem;
    `

    if (originalFrontSide) {
      const frontClone = originalFrontSide.cloneNode(true) as HTMLElement
      frontClone.style.cssText = `
        position: absolute;
        inset: 0;
        transform: none !important;
        backface-visibility: visible !important;
        display: block !important;
        width: 100%;
        height: 100%;
        overflow: visible !important;
      `

      const allElements = frontClone.querySelectorAll("*")
      allElements.forEach((el: Element) => {
        const htmlEl = el as HTMLElement
        htmlEl.style.visibility = "visible"
        htmlEl.style.display = htmlEl.style.display === "none" ? "block" : htmlEl.style.display || "block"
        htmlEl.style.opacity = "1"
      })

      frontCardWrapper.appendChild(frontClone)
    }

    const originalBackSide = originalCard.querySelector('[data-card-side="back"]') as HTMLElement
    const backCardWrapper = document.createElement("div")
    backCardWrapper.style.cssText = `
      width: ${cardWidth}px;
      height: ${cardHeight}px;
      min-height: ${cardHeight}px;
      max-height: ${cardHeight}px;
      position: relative;
      flex-shrink: 0;
      overflow: visible;
      border-radius: 1.5rem;
    `

    if (originalBackSide) {
      const backClone = originalBackSide.cloneNode(true) as HTMLElement
      backClone.style.cssText = `
        position: absolute;
        inset: 0;
        transform: none !important;
        backface-visibility: visible !important;
        display: block !important;
        width: 100%;
        height: 100%;
        overflow: visible !important;
      `

      const allElements = backClone.querySelectorAll("*")
      allElements.forEach((el: Element) => {
        const htmlEl = el as HTMLElement
        htmlEl.style.visibility = "visible"
        htmlEl.style.display = htmlEl.style.display === "none" ? "block" : htmlEl.style.display || "block"
        htmlEl.style.opacity = "1"
      })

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
        /* Hide everything except our print wrapper */
        body > *:not(#print-cards-wrapper) {
          display: none !important;
        }
        
        /* Show print wrapper with proper layout */
        #print-cards-wrapper {
          display: block !important;
          position: static !important;
          background: white !important;
          padding: 1cm !important;
        }
        
        /* Ensure cards are centered and fit on page */
        #print-cards-wrapper > div {
          display: flex !important;
          justify-content: center !important;
          align-items: flex-start !important;
          gap: 1.5cm !important;
          page-break-inside: avoid !important;
        }
        
        /* Remove all transforms and ensure full visibility */
        #print-cards-wrapper *,
        #print-cards-wrapper [data-card-side],
        #print-cards-wrapper [data-card-side] * {
          transform: none !important;
          backface-visibility: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          visibility: visible !important;
          display: block !important;
          overflow: visible !important;
          opacity: 1 !important;
        }
        
        /* Ensure grid layouts remain intact */
        #print-cards-wrapper .grid {
          display: grid !important;
        }
        
        /* Ensure flex layouts remain intact */
        #print-cards-wrapper .flex {
          display: flex !important;
        }
        
        /* Maintain inline elements */
        #print-cards-wrapper .inline-flex {
          display: inline-flex !important;
        }
        
        /* Ensure proper height for card wrappers */
        #print-cards-wrapper > div > div {
          overflow: visible !important;
          min-height: 100% !important;
        }
        
        /* Page setup for landscape with sufficient margins */
        @page {
          size: landscape;
          margin: 1cm;
        }
        
        /* Reduce opacity of decorative patterns for cleaner print */
        .bg-hatch,
        .bg-crosshatch,
        .bg-crosshatch-light,
        .bg-crosshatch-dense {
          opacity: 0.5 !important;
        }
      }
    `
    document.head.appendChild(printStyles)

    await new Promise((resolve) => setTimeout(resolve, 150))

    // Trigger print dialog
    window.print()

    setTimeout(() => {
      if (shareResultsSection) {
        shareResultsSection.style.display = ""
      }
      printWrapper.remove()
      printStyles.remove()
      console.log("[v0] Print cleanup complete")
    }, 100)

    console.log("[v0] Print dialog opened successfully")
    return true
  } catch (error) {
    console.error("[v0] Print dialog error:", error)
    throw new Error("Failed to open print dialog. Please try again.")
  }
}

/**
 * Downloads card as JPG with option for front, back, or both sides
 */
export async function downloadCardAsJPG(address?: string, side: "front" | "back" | "both" = "both") {
  try {
    console.log(`[v0] Downloading ${side} card as JPG...`)

    const cardElement = document.querySelector("[data-pokemon-card]") as HTMLElement
    if (!cardElement) {
      throw new Error("Card element not found. Please ensure the card is fully loaded.")
    }

    const container = cardElement.querySelector("[data-card-container]") as HTMLElement
    if (!container) {
      throw new Error("Card container not found")
    }

    // Capture the body background color to use for the export
    let bodyBg = "#f9f8f4" // default light
    try {
      const computedStyle = window.getComputedStyle(document.body)
      bodyBg = computedStyle.backgroundColor
      // consistency check for transparency
      if (bodyBg === "rgba(0, 0, 0, 0)" || bodyBg === "transparent") {
        bodyBg = "#f9f8f4"
      }
    } catch (e) {
      console.warn("Could not get body background color", e)
    }

    // Get card dimensions
    const rect = container.getBoundingClientRect()
    const width = Math.round(rect.width)
    const height = Math.round(rect.height)

    // Ensure consistent 2:3 aspect ratio
    const aspectRatio = 2 / 3
    const correctedWidth = width
    const correctedHeight = Math.round(width / aspectRatio)

    // 20% margin on each side (relative to card width)
    const marginPercent = 0.2
    const marginX = Math.round(correctedWidth * marginPercent)
    const marginY = Math.round(correctedHeight * marginPercent)

    console.log(`[v0] Card dimensions: ${correctedWidth}x${correctedHeight}, margins: ${marginX}x${marginY}`)

    const shadowPadding = 60 // Enough for shadow-2xl

    const captureCardSide = async (sideType: "front" | "back"): Promise<HTMLCanvasElement> => {
      // Create a specific capture of the side
      const sideElement = container.querySelector(`[data-card-side="${sideType}"]`) as HTMLElement
      if (!sideElement) {
        throw new Error(`${sideType} side not found`)
      }

      const wrapperWidth = correctedWidth + shadowPadding * 2
      const wrapperHeight = correctedHeight + shadowPadding * 2

      const wrapper = document.createElement("div")
      wrapper.style.position = "absolute"
      wrapper.style.left = "-9999px"
      wrapper.style.top = "0"
      wrapper.style.width = `${wrapperWidth}px`
      wrapper.style.height = `${wrapperHeight}px`
      wrapper.style.display = "flex"
      wrapper.style.justifyContent = "center"
      wrapper.style.alignItems = "center"
      wrapper.style.backgroundColor = bodyBg
      wrapper.style.zIndex = "-1000"

      const clone = sideElement.cloneNode(true) as HTMLElement

      // Basic reset on the root clone
      clone.style.position = "relative"
      clone.style.width = `${correctedWidth}px`
      clone.style.height = `${correctedHeight}px`
      clone.style.minHeight = `${correctedHeight}px`
      clone.style.transform = "none"
      clone.style.inset = "auto"
      clone.style.margin = "0"
      clone.style.backfaceVisibility = "visible"
      clone.style.visibility = "visible"
      clone.style.opacity = "1"

      wrapper.appendChild(clone)
      document.body.appendChild(wrapper)

      const scoreCircle = clone.querySelector("[data-score-circle]") as HTMLElement
      if (scoreCircle) {
        const circleRect = scoreCircle.getBoundingClientRect()
        console.log("[v0] Score circle dimensions:", {
          width: circleRect.width,
          height: circleRect.height,
          display: window.getComputedStyle(scoreCircle).display,
          justifyContent: window.getComputedStyle(scoreCircle).justifyContent,
          alignItems: window.getComputedStyle(scoreCircle).alignItems,
        })

        // Force flex centering on score circle
        scoreCircle.style.display = "flex"
        scoreCircle.style.alignItems = "center"
        scoreCircle.style.justifyContent = "center"
      }

      // Wait a tick for DOM to settle
      await new Promise((r) => setTimeout(r, 50))

      try {
        const canvas = await html2canvas(wrapper, {
          backgroundColor: bodyBg,
          scale: 3, // High quality
          width: wrapperWidth,
          height: wrapperHeight,
          logging: false,
          useCORS: true,
          allowTaint: true,
          onclone: (clonedDoc, clonedElement) => {
            const paragraphs = Array.from(clonedElement.querySelectorAll("p"))
            paragraphs.forEach((p) => {
              const text = p.textContent?.trim() || ""
              // Remove subtexts that appear under main values
              if (text.includes("txs") || text === "unique" || text.toLowerCase().includes("transfer")) {
                const styles = window.getComputedStyle(p)
                if (styles.fontSize && Number.parseFloat(styles.fontSize) < 14) {
                  p.style.display = "none"
                }
              }

              // Score text alignment
              if (text === "Score") {
                // The parent should be the flex container with absolute positioning
                if (p.parentElement) {
                  p.parentElement.style.position = "absolute"
                  p.parentElement.style.inset = "0"
                  p.parentElement.style.display = "flex"
                  p.parentElement.style.flexDirection = "column"
                  p.parentElement.style.alignItems = "center"
                  p.parentElement.style.justifyContent = "center"

                  // Style the score number
                  const scoreNumber = p.previousElementSibling as HTMLElement
                  if (scoreNumber) {
                    scoreNumber.style.lineHeight = "1"
                    scoreNumber.style.marginBottom = "0"
                  }

                  // Style the "Score" text
                  p.style.marginTop = "8px"
                  p.style.lineHeight = "1"
                }
              }
            })

            // Remove footer text
            const footerTexts = clonedElement.querySelectorAll("div")
            footerTexts.forEach((el) => {
              if (el.textContent?.trim().toLowerCase() === "onchain wrapped") {
                el.style.display = "none"
              }
            })

            // Base Logo visibility and styling
            const svgs = clonedElement.querySelectorAll("svg")
            svgs.forEach((svg) => {
              if (svg.getAttribute("viewBox") === "0 0 1280 323.84") {
                svg.style.width = "100px"
                svg.style.height = "25px"
                svg.style.display = "block"
                svg.style.visibility = "visible"
                svg.style.opacity = "1"
                svg.style.margin = "0 auto"

                const paths = svg.querySelectorAll("path")
                paths.forEach((path) => {
                  const isDot = path.classList.contains("cls-1") || path.getAttribute("class")?.includes("cls-1")
                  if (isDot) {
                    path.style.fill = "#0052FF"
                    path.setAttribute("fill", "#0052FF")
                  } else {
                    path.style.fill = "#0047bb"
                    path.setAttribute("fill", "#0047bb")
                  }
                })
              }
            })

            // Fix text overflow
            const overflowingDivs = clonedElement.querySelectorAll(".overflow-hidden")
            overflowingDivs.forEach((div) => {
              if (div.querySelector("span, p")) {
                ;(div as HTMLElement).style.overflow = "visible"
              }
            })
            const valueContainers = clonedElement.querySelectorAll(".break-words")
            valueContainers.forEach((el) => {
              const parent = el.parentElement
              if (parent) {
                parent.style.overflow = "visible"
                parent.style.height = "auto"
                parent.style.maxHeight = "none"
              }
            })

            // Progress bar styling
            const progressBars = clonedElement.querySelectorAll(".bg-foreground")
            progressBars.forEach((bar) => {
              const el = bar as HTMLElement
              const parent = el.parentElement
              // Only style if it's inside a skill level bar container
              if (parent && parent.classList.contains("border-foreground")) {
                el.style.backgroundColor = "#0047bb"
                el.style.backgroundImage = "none"
              }
            })
          },
        })

        console.log(`[v0] ${sideType} side captured successfully`)

        return canvas
      } catch (error) {
        console.error(`[v0] Error capturing ${sideType} side:`, error)
        throw error
      } finally {
        document.body.removeChild(wrapper)
      }
    }

    let finalBlob: Blob | undefined

    if (side === "both") {
      const [frontCanvas, backCanvas] = await Promise.all([captureCardSide("front"), captureCardSide("back")])

      const combinedCanvas = document.createElement("canvas")
      combinedCanvas.width = correctedWidth * 2 + shadowPadding * 4
      combinedCanvas.height = correctedHeight

      const combinedCtx = combinedCanvas.getContext("2d")
      if (!combinedCtx) throw new Error("Could not get combined canvas context")

      combinedCtx.drawImage(frontCanvas, shadowPadding, shadowPadding)
      combinedCtx.drawImage(backCanvas, correctedWidth + shadowPadding * 2, shadowPadding)

      finalBlob = await new Promise((resolve) => {
        combinedCanvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
          },
          "image/jpeg",
          0.95,
        )
      })
    } else {
      const canvas = await captureCardSide(side)
      finalBlob = await new Promise((resolve) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
          },
          "image/jpeg",
          0.95,
        )
      })
    }

    if (!finalBlob) {
      throw new Error("Failed to generate final image blob")
    }

    const url = URL.createObjectURL(finalBlob)
    const a = document.createElement("a")
    a.href = url
    a.download = `base-wrapped-2025-${address?.slice(0, 8) || side}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    console.log(`[v0] Download initiated successfully for ${side} side`)
    return true
  } catch (error) {
    console.error(`[v0] Download failed for ${side} side:`, error)
    if (error instanceof Error) {
      throw new Error(`Failed to save image: ${error.message}`)
    }
    throw new Error("Failed to save image. Please try again or contact support.")
  }
}
