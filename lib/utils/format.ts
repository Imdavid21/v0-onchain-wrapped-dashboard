/**
 * Format transaction count to show "10000+" when exceeding 10000
 */
export function formatTransactionCount(count: number): string {
  if (count >= 10000) {
    return "10000+"
  }
  return count.toLocaleString()
}

/**
 * Format large numbers with K/M suffixes
 */
export function formatLargeNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`
  }
  return num.toLocaleString()
}
