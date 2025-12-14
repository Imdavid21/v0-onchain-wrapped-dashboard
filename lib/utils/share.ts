import type { OnchainWrappedData } from "@/types/onchain-wrapped"

export async function generateShareImage(data: OnchainWrappedData): Promise<Blob> {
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

export async function shareToTwitter(data: OnchainWrappedData) {
  const text =
    `My 2025 Onchain Wrapped on Base! 🎉\n\n` +
    `Chain Score: ${data.summary.chainScore}/100\n` +
    `${data.transactions.totalTransactions} transactions | ${data.tokens.uniqueTokensInteracted} tokens | ${data.nfts.uniqueCollectionsOwned} NFT collections\n\n` +
    `#OnchainWrapped #Base`

  const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
  window.open(url, "_blank")
}

export async function shareToFarcaster(data: OnchainWrappedData) {
  const text =
    `My 2025 Onchain Wrapped on Base!\n\n` +
    `Chain Score: ${data.summary.chainScore}/100\n` +
    `${data.transactions.totalTransactions} transactions | ${data.tokens.uniqueTokensInteracted} tokens`

  const url = `https://warpcast.com/~/compose?text=${encodeURIComponent(text)}`
  window.open(url, "_blank")
}

export async function downloadWrappedPDF(data: OnchainWrappedData) {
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
