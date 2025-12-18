/**
 * ENS Resolution API Route
 * Resolves ENS names to addresses using Etherscan v2 API
 */

import { type NextRequest, NextResponse } from "next/server"
import { getENSResolver } from "@/lib/services/ens-resolver"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const ensName = searchParams.get("name")

    if (!ensName) {
      return NextResponse.json({ error: "Missing 'name' parameter" }, { status: 400 })
    }

    if (!ensName.endsWith(".eth")) {
      return NextResponse.json({ error: "Invalid ENS name format (must end with .eth)" }, { status: 400 })
    }

    console.log(`[v0] [API] ENS resolution request: ${ensName}`)

    const resolver = getENSResolver()
    const address = await resolver.resolveENSToAddress(ensName)

    if (!address) {
      return NextResponse.json({ error: "ENS name not found" }, { status: 404 })
    }

    console.log(`[v0] [API] ✓ Resolved ${ensName} -> ${address}`)

    return NextResponse.json({
      ensName,
      address,
      resolvedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error("[v0] [API] ENS resolution error:", error)
    return NextResponse.json(
      {
        error: "Failed to resolve ENS name",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
