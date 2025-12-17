/**
 * Rate Limiter
 * Ensures API calls respect rate limits (3 calls/second for Etherscan)
 */

export class RateLimiter {
  private queue: Array<() => Promise<any>> = []
  private processing = false
  private callsPerSecond: number
  private minDelay: number
  private lastCallTime = 0

  constructor(callsPerSecond = 3) {
    this.callsPerSecond = callsPerSecond
    this.minDelay = Math.ceil(1000 / callsPerSecond) + 50 // Add 50ms safety buffer
    console.log(
      `[v0] [RateLimiter] Initialized with ${callsPerSecond} calls/second (${this.minDelay}ms delay with safety buffer)`,
    )
  }

  async execute<T>(fn: () => Promise<T>, label = "API call"): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          // Calculate delay needed to respect rate limit
          const now = Date.now()
          const timeSinceLastCall = now - this.lastCallTime
          const delayNeeded = Math.max(0, this.minDelay - timeSinceLastCall)

          if (delayNeeded > 0) {
            console.log(`[v0] [RateLimiter] Waiting ${delayNeeded}ms before ${label}`)
            await new Promise((r) => setTimeout(r, delayNeeded))
          }

          console.log(`[v0] [RateLimiter] Executing: ${label}`)
          this.lastCallTime = Date.now()
          const result = await fn()
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })

      if (!this.processing) {
        this.processQueue()
      }
    })
  }

  private async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return
    }

    this.processing = true

    while (this.queue.length > 0) {
      const fn = this.queue.shift()
      if (fn) {
        await fn()
      }
    }

    this.processing = false
  }

  getQueueLength(): number {
    return this.queue.length
  }
}
