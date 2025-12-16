/**
 * Batch fetch and cache wrapped data for multiple addresses
 * Usage: node --import tsx scripts/batch-fetch-addresses.ts
 */

const addresses = [
  "0xe584b655a6d3d818998670f73c9c0702b66498e2",
  "0xc03d7825d2b3ec9d73d581802ab49301c4ebb4d5",
  "0xe67e43b831a541c5fa40de52ab0afbe311514e64",
  "0x2e15d7aa0650de1009710fdd45c3468d75ae1392",
  "0x99e5d4a7fb7ba7281d1f4fc5dce311f1d832796c",
  "0xf368d43f148e1803ec793670183b0ca6a07d3898",
  "0xf567361ff0bcdcad1252c8e2fb8e5d4a9bb4e266",
  "0x66b870ddf78c975af5cd8edc6de25eca81791de1",
  "0x9cbf099ff424979439dfba03f00b5961784c06ce",
  "0x5cdd4d4e5461912f30f5a7951de3e92a6d53c712",
  "0xf71b335a1d9449c381d867f4172fc1bb3d2bfb7b",
  "0x3a8a1f045cd4f7246c6b3a78861269cc6065433a",
  "0xf63f5fcc54f5fd11f3c098053f330e032e4d9259",
  "0xde6b2a06407575b98724818445178c1f5fd53361",
  "0xcd35307501ffa76afd70c839227295b35bf14fd3",
  "0x134575ff75f9882ca905ee1d78c9340c091d6056",
  "0x2f79978041392ebb7f1f741939e63e70c8e70100",
  "0x49329e0a9f7ea3fe0a4f10d755b711146a8f308d",
  "0x5593b57d06458f62b1a4f31a997945a3b51fc2fd",
  "0x59a661f1c909ca13ba3e9114bfdd81e5a420705d",
  "0xf078969e55cabf9ae3f26afeb5ec627b4430f19e",
  "0xba15e9b644685cb845af18a738abd40c6bcd78ed",
  "0x076f3814a9f7e4d8f4ddb653850af7400d3182a1",
  "0xc44fd102415ff62769a4e37c70dea27033a5291f",
  "0x18f84f525e5e23a5ab132237762e9914550b173b",
  "0x2ce910fbba65b454bbaf6a18c952a70f3bcd8299",
  "0xf70da97812cb96acdf810712aa562db8dfa3dbef",
  "0x3f5401a9d0dd2390d1a8c7060672d4b704df6372",
  "0xa7883e0060286b7b9e3a87d8ef9f180a7c2673ce",
  "0xccfa0530b9d52f970d1a2daea670ce58e4176389",
  "0xca686974913389d42f3c5f61010503daccdb487a",
  "0x555187752ef6d73758862b5d364aab362c996d0e",
  "0xe831c8903de820137c13681e78a5780afddf7697",
  "0xe5350e927b904fdb4d2af55c566e269bb3df1941",
  "0x154cd317043a561e5d7bea5363e0ae20d726d70e",
  "0x1e8586f4b85d756586452d40149addb7fff82f33",
  "0xd746a2a6048c5d3aff5766a8c4a0c8cfd2311745",
  "0x60229d204c2bddb6e90c1b88bc3cee4494669f20",
  "0xbabe777e1a43053c273bd8a4e45d0cb6c20f8fc6",
  "0x6af235d2bbe050e6291615b71ca5829658810142",
  "0x9b4da8243fced2f6b0ea59c098ccc6724f309ea0",
  "0xe32e3bd2ec560513cab4757564ca50d13caf9f7f",
  "0xe2e1808ed4cc4a6f701696086838f511ee187d57",
  "0x3f3429d28438cc14133966820b8a9ea61cf1d4f0",
  "0xc451b0191351ce308fdfd779d73814c910fc5ecb",
  "0x36cc7b13029b5dee4034745fb4f24034f3f2ffc6",
  "0x2de9d6f84e28f3a347b97c6a3db51d366e65ba4c",
  "0x2326d4fb2737666dda96bd6314e3d4418246cfe8",
  "0x1a9b315367fc746b479dbb6a143a10cd4642aad8",
  "0x1f84ca2c0a406b32e083e4e41032fd148364df48",
]

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"
const BATCH_SIZE = 5 // Process 5 addresses at a time
const DELAY_BETWEEN_BATCHES = 10000 // 10 seconds delay between batches

async function fetchAndCacheAddress(address: string): Promise<void> {
  console.log(`[Batch] Fetching data for ${address}...`)

  try {
    const response = await fetch(`${API_BASE_URL}/api/wrapped/${address}?refresh=true`)

    if (!response.ok) {
      console.error(`[Batch] Failed to fetch ${address}: ${response.status} ${response.statusText}`)
      return
    }

    const data = await response.json()
    console.log(`[Batch] ✅ Successfully cached ${address} (Score: ${data.summary?.chainScore || 0})`)
  } catch (error) {
    console.error(`[Batch] Error fetching ${address}:`, error)
  }
}

async function processBatch(batch: string[]): Promise<void> {
  console.log(`\n[Batch] Processing batch of ${batch.length} addresses...`)
  await Promise.all(batch.map(fetchAndCacheAddress))
}

async function batchFetchAll(): Promise<void> {
  console.log(`[Batch] Starting batch fetch for ${addresses.length} addresses`)
  console.log(`[Batch] Batch size: ${BATCH_SIZE}, Delay between batches: ${DELAY_BETWEEN_BATCHES}ms\n`)

  const batches: string[][] = []
  for (let i = 0; i < addresses.length; i += BATCH_SIZE) {
    batches.push(addresses.slice(i, i + BATCH_SIZE))
  }

  console.log(`[Batch] Total batches: ${batches.length}\n`)

  for (let i = 0; i < batches.length; i++) {
    console.log(`\n========== Batch ${i + 1}/${batches.length} ==========`)
    await processBatch(batches[i])

    if (i < batches.length - 1) {
      console.log(`\n[Batch] Waiting ${DELAY_BETWEEN_BATCHES}ms before next batch...`)
      await new Promise((resolve) => setTimeout(resolve, DELAY_BETWEEN_BATCHES))
    }
  }

  console.log(`\n[Batch] ========== ALL BATCHES COMPLETED ==========`)
  console.log(`[Batch] Total addresses processed: ${addresses.length}`)
}

// Run the batch fetch
batchFetchAll().catch(console.error)
