"use client"

import type React from "react"
import { useState } from "react"

const OnchainWrappedForm: React.FC = () => {
  const [debouncedAddress, setDebouncedAddress] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!debouncedAddress) return

    setLoading(true)
    setError(null)
    console.log("[v0] Submitting address:", debouncedAddress)

    try {
      const response = await fetch(`/api/wrapped/${debouncedAddress}?refresh=true`)
      const data = await response.json()
      console.log(data)
    } catch (err) {
      setError("An error occurred while fetching the data.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={debouncedAddress}
        onChange={(e) => setDebouncedAddress(e.target.value)}
        placeholder="Enter address"
      />
      <button type="submit" disabled={loading}>
        {loading ? "Loading..." : "Submit"}
      </button>
      {error && <div style={{ color: "red" }}>{error}</div>}
    </form>
  )
}

export default OnchainWrappedForm
