import { createPublicClient, http } from "viem"
import { base, mainnet } from "viem/chains"
import { normalize } from "viem/ens"

// Create public clients for ENS (mainnet) and Basename (base) resolution
const mainnetClient = createPublicClient({
  chain: mainnet,
  transport: http(),
})

const baseClient = createPublicClient({
  chain: base,
  transport: http(),
})

/**
 * Resolves an ENS name or Basename to an Ethereum address
 * @param nameOrAddress - ENS name (e.g., vitalik.eth), Basename (e.g., jesse.base.eth), or Ethereum address
 * @returns The resolved Ethereum address or null if resolution fails
 */
export async function resolveAddressOrName(nameOrAddress: string): Promise<string | null> {
  // If it's already a valid Ethereum address, return it
  if (/^0x[a-fA-F0-9]{40}$/.test(nameOrAddress)) {
    return nameOrAddress
  }

  // If it's an ENS/Basename, resolve it
  if (nameOrAddress.includes(".")) {
    try {
      const normalizedName = normalize(nameOrAddress)

      // Check if it's a Basename (ends with .base.eth)
      if (normalizedName.endsWith(".base.eth")) {
        console.log("[v0] Resolving Basename:", normalizedName)
        const address = await baseClient.getEnsAddress({
          name: normalizedName,
        })

        if (address) {
          console.log("[v0] Basename resolved to:", address)
          return address
        }
      } else {
        // Try ENS resolution on mainnet
        console.log("[v0] Resolving ENS name:", normalizedName)
        const address = await mainnetClient.getEnsAddress({
          name: normalizedName,
        })

        if (address) {
          console.log("[v0] ENS name resolved to:", address)
          return address
        }
      }
    } catch (error) {
      console.error("[v0] Failed to resolve name:", nameOrAddress, error)
      return null
    }
  }

  return null
}

/**
 * Validates if a string is a valid Ethereum address format
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address)
}

/**
 * Checks if a string looks like an ENS/Basename
 */
export function isNameFormat(input: string): boolean {
  return input.includes(".") && !input.startsWith("0x")
}
