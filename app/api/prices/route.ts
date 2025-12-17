import { NextResponse } from "next/server"
import { EtherscanPriceService } from "@/lib/services/etherscan-price-service"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const [ethPrice, hypePrice] = await Promise.all([
      EtherscanPriceService.getETHPrice(),
      EtherscanPriceService.getHYPEPrice(),
    ])

    return NextResponse.json({
      eth: ethPrice,
      hype: hypePrice,
    })
  } catch (error) {
    console.error("[v0] Error fetching prices:", error)
    return NextResponse.json({ error: "Failed to fetch prices" }, { status: 500 })
  }
}
