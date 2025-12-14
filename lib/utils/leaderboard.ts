import { createClient } from "@/lib/supabase/client"

export interface LeaderboardEntry {
  id?: string
  address: string
  basename?: string | null
  score: number
  skill_level: string
  total_transactions: number
  total_volume: number
  active_days: number
  created_at?: string
  updated_at?: string
}

export async function saveToLeaderboard(
  address: string,
  score: number,
  skillLevel: string,
  totalTransactions: number,
  totalVolume: number,
  activeDays: number,
  basename?: string,
): Promise<void> {
  console.log("[v0] saveToLeaderboard called with:", {
    address,
    score,
    skillLevel,
    totalTransactions,
    totalVolume,
    activeDays,
    basename,
  })

  try {
    const supabase = createClient()

    console.log("[v0] Supabase client created, checking for existing entry...")

    // Check if entry already exists
    const { data: existing, error: fetchError } = await supabase
      .from("leaderboard")
      .select("*")
      .eq("address", address)
      .single()

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 is "not found" which is expected for new entries
      console.error("[v0] Error checking existing entry:", fetchError)
      throw fetchError
    }

    console.log("[v0] Existing entry:", existing || "none found")

    if (existing) {
      if (score > existing.score) {
        console.log("[v0] Updating entry with higher score:", score, ">", existing.score)
        const { error } = await supabase
          .from("leaderboard")
          .update({
            score,
            skill_level: skillLevel,
            total_transactions: totalTransactions,
            total_volume: totalVolume,
            active_days: activeDays,
            basename: basename || existing.basename,
            updated_at: new Date().toISOString(),
          })
          .eq("address", address)

        if (error) {
          console.error("[v0] Error updating leaderboard entry:", error)
          throw error
        }
        console.log("[v0] ✅ Updated leaderboard entry for", address, "with new high score:", score)
      } else {
        console.log("[v0] Existing score is higher or equal, not updating")
      }
    } else {
      console.log("[v0] Inserting new entry...")
      const { error } = await supabase.from("leaderboard").insert({
        address,
        basename,
        score,
        skill_level: skillLevel,
        total_transactions: totalTransactions,
        total_volume: totalVolume,
        active_days: activeDays,
      })

      if (error) {
        console.error("[v0] Error inserting leaderboard entry:", error)
        throw error
      }
      console.log("[v0] ✅ Added new leaderboard entry for", address, "with score:", score)
    }
  } catch (error) {
    console.error("[v0] ❌ Error saving to leaderboard:", error)
    throw error
  }
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("leaderboard")
      .select("*")
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })

    if (error) throw error

    return data || []
  } catch (error) {
    console.error("[v0] Error loading leaderboard:", error)
    return []
  }
}

export async function getUserRank(address: string): Promise<number | null> {
  try {
    const leaderboard = await getLeaderboard()
    const index = leaderboard.findIndex((entry) => entry.address.toLowerCase() === address.toLowerCase())
    return index !== -1 ? index + 1 : null
  } catch (error) {
    console.error("[v0] Error getting user rank:", error)
    return null
  }
}
