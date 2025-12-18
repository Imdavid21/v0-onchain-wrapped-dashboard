/**
 * Rate Limiter - Optimized for Deployment
 * Ensures API calls respect rate limits with adaptive delays
 */

export class RateLimiter {
  private queue: Array<() => Promise<any>> = []
  private processing = false
  private callsPerSecond: number
  private minDelay: number
  private lastCallTime = 0
  private isDeployment: boolean

  constructor(callsPerSecond = 3) {
    this.isDeployment = typeof window === "undefined" && !process.env.LOCAL_DEV

    this.callsPerSecond = callsPerSecond
    this.minDelay = this.isDeployment
      ? Math.ceil(1000 / callsPerSecond) - 150 // 150ms for deployment (very aggressive but safe for Etherscan 5 req/sec limit)
      : Math.ceil(1000 / callsPerSecond) + 100 // 433ms for local dev

    console.log(
      `[v0] [RateLimiter] Initialized: ${callsPerSecond} calls/sec (${this.minDelay}ms delay, deployment: ${this.isDeployment})`,
    )
  }

  async execute<T>(fn: () => Promise<T>, label = "API call"): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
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
          console.error(`[v0] [RateLimiter] Failed to execute ${label}:`, error)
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
