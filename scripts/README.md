# Batch Address Processing

## Overview

This script fetches and caches wrapped data for multiple addresses in batches to avoid rate limiting and server overload.

## Usage

### Prerequisites

1. Ensure the development server is running:
```bash
npm run dev
```

2. Ensure all environment variables are configured (see main README.md)

### Running the Script

```bash
node --import tsx scripts/batch-fetch-addresses.ts
```

### Configuration

Edit `scripts/batch-fetch-addresses.ts` to adjust:

- **BATCH_SIZE** (default: 5): Number of addresses to process simultaneously
- **DELAY_BETWEEN_BATCHES** (default: 10000ms): Wait time between batches
- **addresses** array: List of addresses to process

### What It Does

For each address, the script:
1. Fetches comprehensive on-chain data (transactions, tokens, NFTs)
2. Computes analytics and chain score
3. Caches results in Supabase (`wrapped_data_cache` table)
4. Saves to leaderboard with ranking

### Output

```
[Batch] Starting batch fetch for 50 addresses
[Batch] Batch size: 5, Delay between batches: 10000ms

========== Batch 1/10 ==========
[Batch] Fetching data for 0xe584b655a6d3d818998670f73c9c0702b66498e2...
[Batch] ✅ Successfully cached 0xe584b655a6d3d818998670f73c9c0702b66498e2 (Score: 48)
[Batch] Fetching data for 0xc03d7825d2b3ec9d73d581802ab49301c4ebb4d5...
[Batch] ✅ Successfully cached 0xc03d7825d2b3ec9d73d581802ab49301c4ebb4d5 (Score: 62)
...

[Batch] Waiting 10000ms before next batch...

========== Batch 2/10 ==========
...

[Batch] ========== ALL BATCHES COMPLETED ==========
[Batch] Total addresses processed: 50
```

### Error Handling

- Individual address failures don't stop the batch
- Errors are logged but processing continues
- Failed addresses can be retried by running the script again

### Performance

- Processing time: ~5-10 seconds per address
- Batch of 5: ~30-60 seconds
- Full 50 addresses: ~10-15 minutes (with delays)

### Monitoring

Watch the console output for:
- ✅ Success indicators
- Score values for each address
- Any error messages
- Batch progress

### Caching

- Data is cached for 24 hours in `wrapped_data_cache` table
- Subsequent queries for the same address return cached data
- Use `?refresh=true` parameter to force fresh data fetch
