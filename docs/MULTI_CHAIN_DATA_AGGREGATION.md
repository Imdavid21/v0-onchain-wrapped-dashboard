# Multi-Chain Data Aggregation Documentation

## Overview
This document describes the multi-chain data aggregation system that fetches and aggregates blockchain data from multiple networks for comprehensive on-chain analytics.

## Supported Chains

The system currently aggregates data from the following blockchain networks:

1. **Ethereum Mainnet** (Chain ID: 1)
2. **BNB Smart Chain** (Chain ID: 56)
3. **Base** (Chain ID: 8453)
4. **Polygon** (Chain ID: 137)
5. **Arbitrum One** (Chain ID: 42161)

## Date Range

All data is fetched for the period:
- **Start Date**: January 1, 2025 (00:00:00 UTC)
- **End Date**: December 16, 2025 (23:59:59 UTC)

## Data Aggregation Process

### 1. Sequential Fetching with Rate Limiting

To comply with API rate limits (3 calls/second), the system:
- Fetches data sequentially from each chain
- Uses a RateLimiter class with 333ms delays between requests
- Provides real-time progress updates during fetching

### 2. Data Types Aggregated

For each supported chain, the system fetches:

#### Transactions
- All successful and failed transactions
- Gas usage and gas prices
- Transaction types (transfers, swaps, contract calls, etc.)
- **No limit** - fetches all transactions within date range

#### Token Transfers
- ERC-20 token transfer events
- Token metadata (symbol, name, decimals)
- Transfer volumes and counts
- Up to 1,000 transfers per chain

#### NFT Transfers
- ERC-721 and ERC-1155 NFT transfers
- Collection information
- Minting and trading activities
- Up to 500 transfers per chain

#### Token Balances
- Current token holdings across all chains
- Token metadata extraction from transaction history

#### NFT Balances
- NFT ownership across all chains
- Collection diversity metrics

### 3. Aggregation Logic

All data is aggregated using the following principles:

```typescript
// Transaction aggregation example
const allTransactions: WalletTransaction[] = []
for (const chain of chains) {
  const chainTransactions = await fetchFromChain(chain, params)
  // Add chain identifier to each transaction
  const withChainId = chainTransactions.map(tx => ({
    ...tx,
    chainId: chain.chainId,
    chainName: chain.name
  }))
  allTransactions.push(...withChainId)
}
// Sort by timestamp for chronological order
allTransactions.sort((a, b) => b.timestamp - a.timestamp)
```

### 4. Analytics Computation

The `WrappedAnalytics` engine processes aggregated data to compute:

#### Activity Summary
- Total transactions: **Sum across all chains**
- Total volume: **Aggregated USD value**
- Total gas spent: **Combined gas costs**
- Active days: **Unique dates across all chains**
- Most active day/month: **Computed from combined data**

#### Token Analytics
- Unique tokens: **Deduplicated by contract address + chain**
- Top tokens by volume: **Ranked across all chains**
- Top tokens by transaction count: **Global ranking**

#### NFT Analytics
- Unique NFTs: **Deduplicated by contract + tokenId + chain**
- Unique collections: **Cross-chain collection tracking**
- Total mints/transfers: **Aggregated counts**

#### DeFi Analytics
- Protocols used: **Unique protocols across chains**
- DeFi interactions: **Combined interaction count**
- Top protocols: **Ranked by interaction frequency**

#### Social Analytics
- Unique wallets: **Deduplicated wallet addresses**
- Top recipients: **Ranked by interaction count**
- Network graph: **Cross-chain interaction patterns**

#### Chain Score
- Calculated using aggregated metrics
- Considers consistency, intent, gravity, breadth, cost, and social factors
- Score range: 0-100
- Skill levels: NPC (0-10), BEGINNER (11-30), SKILLED (31-50), EXPERT (51-70), ELITE (71-90), LEGENDARY (91-100)

## Data Storage

### Supabase Tables

#### `user_stats`
Stores structured metrics for efficient querying:
- **Address**: User's wallet address (unique constraint)
- **Transaction Metrics**: Total count, volume, gas spent
- **Token Metrics**: Unique tokens, top tokens, transfer counts
- **NFT Metrics**: NFT ownership, collection diversity
- **DeFi Metrics**: Protocol usage, interaction counts
- **Social Metrics**: Wallet interactions, top recipients
- **Score**: Chain score and skill level
- **Full Analytics**: Complete JSONB data for complex queries

**Column Types:**
- `total_transactions`: `bigint` (supports unlimited transaction counts)
- All numeric columns use appropriate types for large numbers
- Text fields for addresses, names, and identifiers
- JSONB for complete analytics data

#### `wrapped_data_cache`
Caches complete analytics results:
- 24-hour cache validity
- Full JSONB storage of computed analytics
- Indexed by address for fast lookup

### Unique Constraints

The `user_stats` table has a unique constraint on the `address` column to enable upsert operations:

```sql
ALTER TABLE user_stats ADD CONSTRAINT user_stats_address_key UNIQUE (address);
```

## Display in UI

### Real Numbers - No Caps

All numbers are displayed **without artificial limits**:

```typescript
// ✅ CORRECT: Shows real aggregated numbers
formatTransactionCount(15234) // Returns "15,234"

// ❌ REMOVED: Old capping behavior
// formatTransactionCount(15234) // Would return "10000+"
```

### Components Showing Aggregated Data

1. **Pokemon Card** (Main card display)
   - Total transactions across all chains
   - Top token by transaction count (global)
   - Total volume in USD
   - Total gas spent
   - Active days
   - Wallet interactions

2. **Summary Card**
   - Success rate (aggregated)
   - Total volume (combined)
   - Gas metrics (totaled)

3. **Activity Card**
   - Transaction type breakdown (all chains)
   - Unique wallets (deduplicated)
   - Protocol usage (combined)

4. **Chain Score Card**
   - Overall chain score (computed from all data)
   - Skill level classification
   - Detailed metrics breakdown

## API Endpoint

### `/api/wrapped/[address]`

**Request:**
```
GET /api/wrapped/0x1234...5678
```

**Query Parameters:**
- `refresh=true`: Force fresh data fetch (bypass cache)

**Response:**
```json
{
  "walletAddress": "0x1234...5678",
  "timeRange": {
    "startDate": "2025-01-01T00:00:00.000Z",
    "endDate": "2025-12-16T23:59:59.000Z",
    "label": "2025"
  },
  "summary": {
    "chainScore": 85,
    "totalTransactions": 15234,
    "totalVolumeUSD": "125000.50",
    "totalGasSpentUSD": "450.25",
    "totalDaysActive": 180,
    ...
  },
  "transactions": { ... },
  "tokens": { ... },
  "nfts": { ... },
  "defi": { ... },
  "social": { ... }
}
```

## Rate Limiting Strategy

### RateLimiter Class

```typescript
class RateLimiter {
  private requestsPerSecond: number
  private minDelay: number
  
  constructor(requestsPerSecond: number) {
    this.requestsPerSecond = requestsPerSecond
    this.minDelay = 1000 / requestsPerSecond // 333ms for 3 req/s
  }
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    // Waits at least minDelay between requests
    // Queues requests to prevent bursts
  }
}
```

### Progress Tracking

Real-time progress updates during data fetching:

```typescript
const progressCallback = ({ step, current, total, chain }) => {
  console.log(`[${current}/${total}] ${step} - ${chain}`)
}

// Progress stages:
// 1. Fetching transactions from Ethereum...
// 2. Fetching transactions from BNB Smart Chain...
// 3. Fetching token balances from Base...
// ... etc.
```

## Performance Considerations

### Fetching Time
- **Sequential fetching**: ~30-60 seconds total
- **Rate limited**: 333ms minimum between requests
- **Parallel per chain**: Up to 10,000 transactions fetched per chain

### Caching Strategy
- **Cache duration**: 24 hours
- **Cache key**: Wallet address (lowercase)
- **Cache invalidation**: Automatic after 24 hours or manual refresh

### Database Performance
- **Indexes**: Created on `total_transactions`, `chain_score`, and `address`
- **JSONB storage**: Enables complex queries without schema changes
- **Upsert operations**: Prevents duplicate entries

## Error Handling

### Graceful Degradation
- If one chain fails, others continue
- Partial data is still processed
- Empty arrays returned for failed fetches

### Timeout Protection
- 60 seconds for transaction fetching
- 30 seconds for balance fetching
- 45 seconds for transfer fetching

### Retry Logic
- No automatic retries (to prevent rate limit issues)
- User can manually trigger refresh

## Future Enhancements

### Additional Chains
Potential chains to add:
- Optimism
- Avalanche
- Fantom
- Cronos
- zkSync Era

### Enhanced Aggregation
- Cross-chain bridge detection
- Multi-chain wallet clustering
- Chain-specific analytics breakdowns
- Historical trend analysis

### Performance Improvements
- Parallel fetching with shared rate limiter
- Incremental updates (only fetch new data)
- Background processing for large wallets
- WebSocket streaming for real-time updates

## Debugging

### Console Logs

The system provides detailed logging:

```
[v0] [MultiChain] Initializing multi-chain service...
[v0] [MultiChain] [Ethereum] Fetching: account/txlist
[v0] [MultiChain] [Ethereum] Found 3,245 transactions in date range
[v0] [MultiChain] [Base] Fetching: account/txlist
[v0] [MultiChain] [Base] Found 8,123 transactions in date range
...
[v0] [MultiChain] Total aggregated transactions: 15,234
[v0] [API] Transaction distribution by chain: {
  Ethereum: 3245,
  "BNB Smart Chain": 1456,
  Base: 8123,
  Polygon: 1890,
  "Arbitrum One": 520
}
```

### Verifying Data Accuracy

To verify aggregation is working correctly:

1. Check transaction distribution in console logs
2. Verify chain IDs are present on transactions
3. Confirm no duplicate transactions (same hash + chain)
4. Validate total counts match sum of individual chains

## Conclusion

The multi-chain aggregation system provides comprehensive on-chain analytics by:
- Fetching data from 5 major blockchain networks
- Respecting API rate limits with sequential processing
- Aggregating and deduplicating data intelligently
- Computing meaningful metrics across all chains
- Storing results efficiently in Supabase
- Displaying real numbers without artificial caps

All displayed metrics represent **true aggregated values** across all supported chains, giving users a complete picture of their on-chain activity.
