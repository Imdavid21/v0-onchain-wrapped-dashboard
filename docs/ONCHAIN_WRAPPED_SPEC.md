# Onchain Wrapped - Technical Specification

## Overview
A Spotify Wrapped-style dashboard that summarizes a user's blockchain activity across multiple chains using Etherscan V2 API.

---

## 1. Data Model (TypeScript Types/Interfaces)

```typescript
// Core User Activity Data
export interface OnchainWrappedData {
  walletAddress: string;
  timeRange: TimeRange;
  summary: ActivitySummary;
  transactions: TransactionAnalytics;
  tokens: TokenAnalytics;
  nfts: NFTAnalytics;
  defi: DeFiAnalytics;
  social: SocialAnalytics;
  milestones: Milestone[];
  topCounterparties: Counterparty[];
}

export interface TimeRange {
  startDate: Date;
  endDate: Date;
  label: string; // "2024", "Last 12 Months", "All Time"
}

export interface ActivitySummary {
  firstTransactionDate: Date;
  lastTransactionDate: Date;
  totalDaysActive: number;
  mostActiveDayOfWeek: string;
  mostActiveMonth: string;
  longestStreakDays: number;
  totalGasSpentETH: string;
  totalGasSpentUSD: string;
  chainScore: number; // 0-100 engagement score
}

export interface TransactionAnalytics {
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  averageGasPrice: string;
  totalValueTransferredUSD: string;
  transactionsByMonth: MonthlyData[];
  mostActiveDay: DayActivity;
  transactionTypes: TransactionTypeBreakdown;
}

export interface TransactionTypeBreakdown {
  transfers: number;
  swaps: number;
  nftMints: number;
  nftTrades: number;
  defiInteractions: number;
  contractDeployments: number;
  other: number;
}

export interface TokenAnalytics {
  uniqueTokensInteracted: number;
  totalTokensReceived: number;
  totalTokensSent: number;
  netTokenFlow: number; // positive = accumulator, negative = spender
  topTokensByVolume: TokenVolume[];
  topTokensByTransactionCount: TokenVolume[];
  favoriteToken: TokenVolume; // most used
  rareDappInteractions: string[]; // unusual protocols
}

export interface TokenVolume {
  symbol: string;
  name: string;
  address: string;
  volumeUSD: string;
  transactionCount: number;
  imageUrl?: string;
}

export interface NFTAnalytics {
  totalNFTsMinted: number;
  totalNFTsReceived: number;
  totalNFTsSent: number;
  totalNFTsBurned: number;
  uniqueCollectionsOwned: number;
  uniqueCollectionsInteracted: number;
  topCollections: NFTCollection[];
  firstNFT: NFTItem | null;
  mostRecentNFT: NFTItem | null;
  estimatedNFTPortfolioValueUSD: string;
}

export interface NFTCollection {
  name: string;
  address: string;
  itemCount: number;
  floorPriceETH?: string;
  imageUrl?: string;
}

export interface NFTItem {
  collectionName: string;
  tokenId: string;
  name: string;
  imageUrl?: string;
  mintDate: Date;
}

export interface DeFiAnalytics {
  totalProtocolsUsed: number;
  topProtocols: ProtocolInteraction[];
  totalValueSwapped: string;
  totalLiquidityProvided: string;
  totalYieldEarned: string;
  riskProfile: 'conservative' | 'moderate' | 'aggressive';
}

export interface ProtocolInteraction {
  protocolName: string;
  category: string; // DEX, Lending, Yield, etc.
  interactionCount: number;
  totalVolumeUSD: string;
  logoUrl?: string;
}

export interface SocialAnalytics {
  uniqueWalletsInteractedWith: number;
  topRecipients: Counterparty[];
  topSenders: Counterparty[];
  communityScore: number; // based on interaction diversity
}

export interface Counterparty {
  address: string;
  ensName?: string;
  basename?: string;
  interactionCount: number;
  totalVolumeUSD: string;
  avatarUrl?: string;
}

export interface Milestone {
  type: 'first_tx' | 'nft_count' | 'gas_milestone' | 'protocol_explorer' | 'whale_tx' | 'streak';
  title: string;
  description: string;
  date: Date;
  icon: string;
  rarity: 'common' | 'rare' | 'legendary';
}

export interface MonthlyData {
  month: string;
  transactionCount: number;
  volumeUSD: string;
}

export interface DayActivity {
  date: string;
  transactionCount: number;
  volumeUSD: string;
}

// API Response Types
export interface WalletTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasUsed: string;
  gasPrice: string;
  timestamp: number;
  status: 'success' | 'failed';
  methodId?: string;
  functionName?: string;
}

export interface TokenBalance {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  valueUSD?: string;
  logo?: string;
}

export interface NFTBalance {
  contractAddress: string;
  tokenId: string;
  name: string;
  collectionName: string;
  imageUrl?: string;
  floorPrice?: string;
}
```

---

## 2. Data Sources / API Hooks / SDK Calls

### Etherscan V2 API Integration (Primary Data Source)
All blockchain data fetching uses exclusively Etherscan V2 API across all supported chains (Ethereum, Base, Polygon, Arbitrum, HyperEVM).

```typescript
// Multi-chain Etherscan V2 API service
import { multiChainService } from '@/lib/api/multi-chain-service';

const data = await multiChainService.fetchAllChains(address);
// Returns aggregated data from all 5 chains
```

### No External SDKs
- ✅ Etherscan V2 API only (no OnchainKit, Wagmi, or other SDKs)
- ✅ Server-side data fetching via API routes
- ✅ Rate limiting: 3 requests/second with proper delays

### Custom Hooks Architecture
```typescript
// hooks/use-wrapped-data.ts
export function useWrappedData(
  address: string,
  forceRefresh?: boolean
): {
  data: OnchainWrappedData | null;
  isLoading: boolean;
  error: Error | null;
}
```

### Data Fetching Strategy
```typescript
// lib/api/multi-chain-service.ts
export class MultiChainService {
  async fetchAllChains(address: string): Promise<AggregatedData>
  async fetchChain(chainId: number, address: string): Promise<ChainData>
}

// lib/analytics/wrapped-analytics.ts
export class WrappedAnalytics {
  computeChainBreakdown(transactions: Transaction[]): ChainBreakdown
  computeScoring(data: AnalyticsData): Score
  calculateDominantChain(chainBreakdown: ChainBreakdown): Chain
}
```

---

## 3. Component / Page Structure

```
app/
├── page.tsx                          # Landing page with wallet address input
├── wrapped/
│   └── [address]/
│       └── page.tsx                  # Main wrapped dashboard
│
components/
├── wrapped/
│   ├── WrappedDashboard.tsx         # Main container
│   ├── WrappedHeader.tsx            # User info + time range selector
│   ├── WrappedSection.tsx           # Reusable section wrapper
│   │
│   ├── sections/
│   │   ├── HeroSection.tsx          # Opening stats
│   │   ├── ActivityOverview.tsx     # Total transactions, days active
│   │   ├── TransactionTimeline.tsx  # Monthly chart
│   │   ├── GasReport.tsx            # Total gas, avg gas price
│   │   ├── TokenInsights.tsx        # Top tokens, favorite token
│   │   ├── NFTGallery.tsx           # NFT collections + highlights
│   │   ├── DeFiActivity.tsx         # Protocols used, swaps
│   │   ├── SocialGraph.tsx          # Top counterparties
│   │   ├── MilestonesCarousel.tsx   # Achievement cards
│   │   └── WrappedSummary.tsx       # Final summary + share
│   │
│   ├── visualizations/
│   │   ├── ActivityChart.tsx        # Recharts line/bar chart
│   │   ├── TokenDistribution.tsx    # Pie chart
│   │   ├── HeatmapCalendar.tsx      # Activity heatmap
│   │   └── StatCard.tsx             # Metric display card
│   │
│   ├── ui/
│   │   ├── MilestoneCard.tsx
│   │   ├── TokenCard.tsx
│   │   ├── NFTCard.tsx
│   │   └── ShareButton.tsx
│   │
│   └── WrappedLoading.tsx           # Loading skeleton
│
lib/
├── api/
│   ├── multi-chain-service.ts       # Multi-chain API client
│   └── cache.ts                     # Response caching
├── analytics/
│   ├── wrapped-analytics.ts           # Analytics engine
│   ├── milestones.ts                # Milestone detection
│   └── scoring.ts                   # Engagement scoring
└── utils/
    ├── formatters.ts                # Number/date formatters
    └── constants.ts                 # Chain configs, colors
```

### Key Component Architecture

```typescript
// app/page.tsx - Landing Page
- Hero with "Enter Your Ethereum Address to See Your Wrapped"
- Input field for wallet address
- Time range selector (2024, Last 12 Months, All Time)
- Redirect to /wrapped/[address] on submit

// app/wrapped/[address]/page.tsx
- Server component that validates address
- Renders <WrappedDashboard address={address} />

// components/wrapped/WrappedDashboard.tsx
- Uses useWrappedData hook
- Loading state with skeleton
- Error boundary
- Scroll-reveal animations for sections
- Section navigation/progress indicator
```

---

## 4. Sample UI Outline

### Page Flow (Vertical Scroll with Reveal Animations)

#### Section 1: Hero / Welcome
```
┌─────────────────────────────────────────┐
│         YOUR 2024 ONCHAIN WRAPPED       │
│                                         │
│          [Wallet Avatar]                │
│        vitalik.eth (0x1234...)         │
│                                         │
│    You've been onchain for 287 days    │
└─────────────────────────────────────────┘
```

#### Section 2: Activity Overview
```
┌─────────────────────────────────────────┐
│         YOUR ONCHAIN JOURNEY            │
│                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  │   342    │  │   287    │  │  $1,234  │
│  │   TXs    │  │   Days   │  │   Gas    │
│  └──────────┘  └──────────┘  └──────────┘
│                                         │
│  Most Active: Thursdays in September   │
└─────────────────────────────────────────┘
```

#### Section 3: Transaction Timeline
```
┌─────────────────────────────────────────┐
│         WHEN YOU WERE ONCHAIN           │
│                                         │
│  [Bar Chart: Transactions by Month]    │
│                                         │
│  Peak Activity: September (82 txs)     │
│  Longest Streak: 15 days               │
└─────────────────────────────────────────┘
```

#### Section 4: Gas Report
```
┌─────────────────────────────────────────┐
│           GAS REPORT                    │
│                                         │
│  You spent $1,234.56 on gas             │
│  Average: $3.61 per transaction         │
│                                         │
│  You were a gas optimizer! 💚           │
│  Below average gas prices used          │
└─────────────────────────────────────────┘
```

#### Section 5: Token Insights
```
┌─────────────────────────────────────────┐
│         YOUR TOKEN JOURNEY              │
│                                         │
│  Interacted with 23 different tokens   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │ 🥇 USDC  - $45K volume          │   │
│  │ 🥈 ETH   - $32K volume          │   │
│  │ 🥉 DEGEN - $12K volume          │   │
│  └─────────────────────────────────┘   │
│                                         │
│  You're a USDC power user! 💪          │
└─────────────────────────────────────────┘
```

#### Section 6: NFT Gallery
```
┌─────────────────────────────────────────┐
│         YOUR NFT COLLECTION             │
│                                         │
│  Minted: 12 | Collected: 8 | Sent: 3   │
│                                         │
│  [Grid of Top NFT Thumbnails]          │
│                                         │
│  Top Collections:                       │
│  • Base Gods (5 items)                  │
│  • Zorbs (3 items)                      │
└─────────────────────────────────────────┘
```

#### Section 7: DeFi Activity
```
┌─────────────────────────────────────────┐
│         DEFI EXPLORER                   │
│                                         │
│  You used 8 different protocols        │
│                                         │
│  Most Used: Uniswap (45 swaps)         │
│  Total Swapped: $67,890                │
│                                         │
│  Risk Profile: Moderate Adventurer 🧭   │
└─────────────────────────────────────────┘
```

#### Section 8: Social Graph
```
┌─────────────────────────────────────────┐
│         YOUR ONCHAIN NETWORK            │
│                                         │
│  Connected with 89 unique wallets      │
│                                         │
│  Top Connections:                       │
│  [Avatar] friend.eth (23 interactions) │
│  [Avatar] base.eth (15 interactions)   │
│  [Avatar] 0xabc... (12 interactions)   │
│                                         │
│  Community Score: 78/100 🌟            │
└─────────────────────────────────────────┘
```

#### Section 9: Milestones
```
┌─────────────────────────────────────────┐
│         ACHIEVEMENTS UNLOCKED           │
│                                         │
│  [Carousel of Milestone Cards]         │
│                                         │
│  🎯 First Transaction                   │
│  📅 January 15, 2024                    │
│                                         │
│  🔥 100 Transaction Milestone           │
│  🐳 Whale Watcher (tx > $10K)          │
│  🎨 NFT Collector                       │
└─────────────────────────────────────────┘
```

#### Section 10: Grand Finale
```
┌─────────────────────────────────────────┐
│      THANKS FOR BEING ONCHAIN! 🚀       │
│                                         │
│          Your Onchain Score             │
│               87/100                    │
│                                         │
│   You're a "Base Native" 🔵           │
│                                         │
│  [Share on Twitter] [Download PNG]     │
│                                         │
│   See you next year! Keep building 💙   │
└─────────────────────────────────────────┘
```

---

## 5. Workflow / Algorithm Specification

### Data Pipeline

```typescript
/**
 * STEP 1: DATA COLLECTION
 * Fetch all required raw data from APIs
 */
async function fetchRawData(address: string, timeRange: TimeRange) {
  const [
    transactions,
    tokenBalances,
    tokenTransfers,
    nftBalances,
    nftTransfers,
    ensName,
    basename
  ] = await Promise.all([
    api.getTransactions(address, timeRange),
    api.getTokenBalances(address),
    api.getTokenTransfers(address, timeRange),
    api.getNFTBalances(address),
    api.getNFTTransfers(address, timeRange),
    api.getENSName(address),
    api.getBasename(address)
  ]);
  
  return { transactions, tokenBalances, tokenTransfers, nftBalances, nftTransfers, ensName, basename };
}

/**
 * STEP 2: TRANSACTION ANALYTICS
 * Compute transaction-level metrics
 */
function computeTransactionAnalytics(transactions: WalletTransaction[]): TransactionAnalytics {
  // Filter by success/failure
  const successful = transactions.filter(tx => tx.status === 'success');
  const failed = transactions.filter(tx => tx.status === 'failed');
  
  // Calculate total gas spent
  const totalGasETH = transactions.reduce((sum, tx) => 
    sum + (BigInt(tx.gasUsed) * BigInt(tx.gasPrice)), 0n
  );
  
  // Group by month
  const byMonth = groupByMonth(transactions);
  
  // Classify transaction types by method ID / to address
  const types = classifyTransactionTypes(transactions);
  
  // Find most active day
  const byDay = groupByDay(transactions);
  const mostActiveDay = Object.entries(byDay)
    .sort((a, b) => b[1].length - a[1].length)[0];
  
  return {
    totalTransactions: transactions.length,
    successfulTransactions: successful.length,
    failedTransactions: failed.length,
    totalGasSpentETH: formatEther(totalGasETH),
    transactionsByMonth: byMonth,
    mostActiveDay,
    transactionTypes: types
  };
}

/**
 * STEP 3: TOKEN ANALYTICS
 * Analyze token transfers and compute metrics
 */
function computeTokenAnalytics(transfers: TokenTransfer[], address: string): TokenAnalytics {
  // Separate incoming/outgoing
  const received = transfers.filter(t => t.to.toLowerCase() === address.toLowerCase());
  const sent = transfers.filter(t => t.from.toLowerCase() === address.toLowerCase());
  
  // Count unique tokens
  const uniqueTokens = new Set(transfers.map(t => t.contractAddress));
  
  // Aggregate volume by token
  const volumeByToken = aggregateTokenVolume(transfers);
  
  // Sort by volume and transaction count
  const byVolume = sortBy(volumeByToken, 'volumeUSD').slice(0, 10);
  const byCount = sortBy(volumeByToken, 'transactionCount').slice(0, 10);
  
  // Most frequent = favorite
  const favoriteToken = byCount[0];
  
  return {
    uniqueTokensInteracted: uniqueTokens.size,
    totalTokensReceived: received.length,
    totalTokensSent: sent.length,
    netTokenFlow: received.length - sent.length,
    topTokensByVolume: byVolume,
    topTokensByTransactionCount: byCount,
    favoriteToken
  };
}

/**
 * STEP 4: NFT ANALYTICS
 * Analyze NFT mints, transfers, and holdings
 */
function computeNFTAnalytics(
  nftTransfers: NFTTransfer[],
  nftBalances: NFTBalance[],
  address: string
): NFTAnalytics {
  // Mints: from = null address
  const mints = nftTransfers.filter(t => t.from === ZERO_ADDRESS);
  
  // Received: to = user address
  const received = nftTransfers.filter(t => 
    t.to.toLowerCase() === address.toLowerCase() && t.from !== ZERO_ADDRESS
  );
  
  // Sent: from = user address
  const sent = nftTransfers.filter(t => 
    t.from.toLowerCase() === address.toLowerCase() && t.to !== ZERO_ADDRESS
  );
  
  // Burns: to = null address
  const burned = nftTransfers.filter(t => t.to === ZERO_ADDRESS);
  
  // Aggregate by collection
  const collectionCounts = aggregateByCollection(nftBalances);
  
  // First and most recent NFT
  const sortedByDate = [...nftTransfers].sort((a, b) => a.timestamp - b.timestamp);
  const firstNFT = sortedByDate[0];
  const mostRecentNFT = sortedByDate[sortedByDate.length - 1];
  
  return {
    totalNFTsMinted: mints.length,
    totalNFTsReceived: received.length,
    totalNFTsSent: sent.length,
    totalNFTsBurned: burned.length,
    uniqueCollectionsOwned: collectionCounts.filter(c => c.count > 0).length,
    topCollections: collectionCounts.slice(0, 5),
    firstNFT,
    mostRecentNFT
  };
}

/**
 * STEP 5: DEFI ANALYTICS
 * Identify DeFi interactions and protocols
 */
function computeDeFiAnalytics(transactions: WalletTransaction[]): DeFiAnalytics {
  // Map contract addresses to known protocols
  const protocolMap = getKnownProtocols();
  
  const defiTxs = transactions.filter(tx => 
    protocolMap.has(tx.to.toLowerCase())
  );
  
  // Aggregate by protocol
  const protocolStats = aggregateByProtocol(defiTxs, protocolMap);
  
  // Classify user as conservative/moderate/aggressive based on:
  // - Protocol types (lending = conservative, leverage = aggressive)
  // - Transaction size
  // - Frequency
  const riskProfile = classifyRiskProfile(protocolStats);
  
  return {
    totalProtocolsUsed: protocolStats.length,
    topProtocols: protocolStats.slice(0, 10),
    riskProfile
  };
}

/**
 * STEP 6: SOCIAL ANALYTICS
 * Analyze wallet interactions
 */
function computeSocialAnalytics(
  transactions: WalletTransaction[],
  tokenTransfers: TokenTransfer[],
  address: string
): SocialAnalytics {
  // Collect all counterparties
  const counterparties = new Set<string>();
  
  transactions.forEach(tx => {
    if (tx.from.toLowerCase() === address.toLowerCase()) {
      counterparties.add(tx.to.toLowerCase());
    } else if (tx.to.toLowerCase() === address.toLowerCase()) {
      counterparties.add(tx.from.toLowerCase());
    }
  });
  
  // Count interactions per counterparty
  const interactionCounts = countInteractions(transactions, tokenTransfers, address);
  
  // Get ENS/Basename for top counterparties
  const topCounterparties = await enrichCounterparties(
    interactionCounts.slice(0, 10)
  );
  
  // Community score: diversity of interactions
  const communityScore = calculateCommunityScore(interactionCounts);
  
  return {
    uniqueWalletsInteractedWith: counterparties.size,
    topRecipients: topCounterparties.filter(c => c.type === 'recipient'),
    topSenders: topCounterparties.filter(c => c.type === 'sender'),
    communityScore
  };
}

/**
 * STEP 7: MILESTONE DETECTION
 * Identify special achievements
 */
function computeMilestones(data: OnchainWrappedData): Milestone[] {
  const milestones: Milestone[] = [];
  
  // First transaction
  milestones.push({
    type: 'first_tx',
    title: 'Genesis Transaction',
    description: 'Your first step onchain',
    date: data.summary.firstTransactionDate,
    icon: '🎯',
    rarity: 'legendary'
  });
  
  // Transaction count milestones (100, 500, 1000+)
  if (data.transactions.totalTransactions >= 1000) {
    milestones.push({
      type: 'nft_count',
      title: 'Onchain Veteran',
      description: '1000+ transactions completed',
      icon: '🏆',
      rarity: 'legendary'
    });
  }
  
  // Whale transactions (> $10,000)
  const whaleTxs = findLargeTransactions(data.transactions, 10000);
  if (whaleTxs.length > 0) {
    milestones.push({
      type: 'whale_tx',
      title: 'Whale Watcher',
      description: 'Moved $10K+ in a single transaction',
      icon: '🐳',
      rarity: 'rare'
    });
  }
  
  // Gas efficiency (if below median)
  if (isGasEfficient(data.transactions)) {
    milestones.push({
      type: 'gas_milestone',
      title: 'Gas Optimizer',
      description: 'Consistently used low gas prices',
      icon: '⚡',
      rarity: 'rare'
    });
  }
  
  // Protocol explorer (used 10+ different protocols)
  if (data.defi.totalProtocolsUsed >= 10) {
    milestones.push({
      type: 'protocol_explorer',
      title: 'DeFi Explorer',
      description: 'Used 10+ different protocols',
      icon: '🧭',
      rarity: 'rare'
    });
  }
  
  // Long streak
  if (data.summary.longestStreakDays >= 7) {
    milestones.push({
      type: 'streak',
      title: 'Consistency King',
      description: `${data.summary.longestStreakDays} day streak`,
      icon: '🔥',
      rarity: 'rare'
    });
  }
  
  return milestones;
}

/**
 * STEP 8: ACTIVITY SUMMARY
 * Compute high-level summary metrics
 */
function computeActivitySummary(
  transactions: WalletTransaction[],
  analytics: Partial<OnchainWrappedData>
): ActivitySummary {
  // First and last transaction dates
  const sorted = [...transactions].sort((a, b) => a.timestamp - b.timestamp);
  const firstDate = new Date(sorted[0].timestamp * 1000);
  const lastDate = new Date(sorted[sorted.length - 1].timestamp * 1000);
  
  // Count unique days with activity
  const uniqueDays = new Set(transactions.map(tx => 
    new Date(tx.timestamp * 1000).toISOString().split('T')[0]
  ));
  
  // Find most active day of week
  const byDayOfWeek = groupByDayOfWeek(transactions);
  const mostActiveDayOfWeek = Object.keys(byDayOfWeek).sort(
    (a, b) => byDayOfWeek[b].length - byDayOfWeek[a].length
  )[0];
  
  // Find most active month
  const byMonth = groupByMonth(transactions);
  const mostActiveMonth = Object.keys(byMonth).sort(
    (a, b) => byMonth[b].length - byMonth[a].length
  )[0];
  
  // Longest streak
  const longestStreak = findLongestStreak(uniqueDays);
  
  // Chain score: 0-100 based on activity, diversity, engagement
  const chainScore = calculateChainScore(analytics);
  
  return {
    firstTransactionDate: firstDate,
    lastTransactionDate: lastDate,
    totalDaysActive: uniqueDays.size,
    mostActiveDayOfWeek,
    mostActiveMonth,
    longestStreakDays: longestStreak,
    totalGasSpentETH: analytics.transactions.totalGasSpentETH,
    chainScore
  };
}

/**
 * STEP 9: CHAIN SCORE CALCULATION
 * Overall engagement score 0-100
 */
function calculateChainScore(data: Partial<OnchainWrappedData>): number {
  let score = 0;
  
  // Activity frequency (30 points max)
  const txCount = data.transactions?.totalTransactions || 0;
  score += Math.min(30, (txCount / 500) * 30);
  
  // Diversity (30 points max)
  const tokensDiversity = (data.tokens?.uniqueTokensInteracted || 0) / 50;
  const protocolsDiversity = (data.defi?.totalProtocolsUsed || 0) / 20;
  score += Math.min(30, (tokensDiversity + protocolsDiversity) * 15);
  
  // Social engagement (20 points max)
  const socialScore = data.social?.communityScore || 0;
  score += (socialScore / 100) * 20;
  
  // Consistency (20 points max)
  const daysActive = data.summary?.totalDaysActive || 0;
  score += Math.min(20, (daysActive / 180) * 20);
  
  return Math.round(Math.min(100, score));
}
```

---

## 6. Edge Cases & Limitations

### Handling Edge Cases

#### 1. **Zero Activity / New Wallet**
```typescript
if (transactions.length === 0) {
  return {
    type: 'empty_state',
    message: "Your onchain journey hasn't started yet!",
    cta: "Make your first transaction to see your Wrapped next year"
  };
}
```

#### 2. **Whale Wallets (1M+ transactions)**
```typescript
// Implement pagination and sampling
const MAX_TRANSACTIONS = 100_000;
if (estimatedTxCount > MAX_TRANSACTIONS) {
  // Sample every Nth transaction
  const samplingRate = Math.ceil(estimatedTxCount / MAX_TRANSACTIONS);
  transactions = sampleTransactions(allTransactions, samplingRate);
  
  // Show disclaimer
  disclaimer = "Analysis based on representative sample of transactions";
}
```

#### 3. **Privacy-Conscious Users**
```typescript
// Allow users to hide certain data points
const privacySettings = {
  hideGasSpent: boolean;
  hideTokenAmounts: boolean;
  hideCounterparties: boolean;
  anonymizeAddresses: boolean;
};

// Respect privacy in display
if (privacySettings.hideTokenAmounts) {
  // Show "Hidden" or just show relative rankings
}
```

#### 4. **Missing Token Metadata**
```typescript
// Fallback for unknown tokens
if (!token.symbol) {
  token.symbol = `Token ${token.address.slice(0, 6)}`;
  token.name = 'Unknown Token';
  token.imageUrl = '/placeholder-token.svg';
}
```

#### 5. **Failed API Calls**
```typescript
// Graceful degradation
try {
  const nftData = await fetchNFTData(address);
} catch (error) {
  console.error('NFT data unavailable:', error);
  nftData = {
    available: false,
    message: 'NFT data temporarily unavailable'
  };
}

// Show partial wrapped with available data
```

#### 6. **Contract Wallets / Multisigs**
```typescript
// Detect contract wallets
const isContract = await checkIfContract(address);

if (isContract) {
  // Adjust analytics (different patterns than EOAs)
  // May have automated transactions, higher gas usage
  disclaimer = "Contract wallet detected - metrics may differ from typical usage";
}
```

#### 7. **Token Price Data Unavailable**
```typescript
// If USD prices unavailable for historical dates
if (!historicalPrice) {
  // Use current price with disclaimer, or
  // Show metrics in native token amounts only
  showInTokenAmounts = true;
}
```

#### 8. **Rate Limiting**
```typescript
// Implement caching layer
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

async function getCachedData(address: string) {
  const cached = await cache.get(`wrapped:${address}`);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  // Fetch fresh data with exponential backoff
  const data = await fetchWithRetry(address);
  await cache.set(`wrapped:${address}`, { data, timestamp: Date.now() });
  return data;
}
```

#### 9. **Spam Tokens / NFTs**
```typescript
// Filter out likely spam
function filterSpam(tokens: TokenBalance[]): TokenBalance[] {
  return tokens.filter(token => {
    // Remove tokens with suspicious characteristics
    if (token.valueUSD < 0.01) return false; // Dust
    if (isKnownSpam(token.address)) return false;
    if (token.name.includes('http') || token.name.includes('claim')) return false;
    return true;
  });
}
```

#### 10. **Cross-Chain Activity**
```typescript
// Base-only vs multi-chain
if (userWantsMultiChain) {
  // Fetch data from multiple chains
  // Aggregate metrics across chains
  const chains = [base, ethereum, polygon, arbitrum, hyperEVM];
  const allData = await Promise.all(
    chains.map(chain => fetchWrappedData(address, chain))
  );
  
  // Merge and aggregate
  return mergeChainData(allData);
}
```

### Performance Optimizations

1. **Lazy Loading**: Load sections progressively as user scrolls
2. **Server-Side Computation**: Pre-compute analytics on server
3. **Incremental Updates**: Cache partial results, only fetch new data
4. **Web Workers**: Offload heavy computations to workers
5. **Image Optimization**: Use Next.js Image component for NFT images

---

## 7. Assumptions & Requirements

### Assumptions

1. **Wallet Address Input**: User provides Ethereum address directly (no wallet connection required)
2. **Multi-Chain Support**: Data aggregated from 5 chains (Ethereum, Base, Polygon, Arbitrum, HyperEVM)
3. **Public Data**: Only public blockchain data is analyzed (no private data)
4. **Time Zones**: All timestamps in UTC, converted to user's local time
5. **ERC Standards**: Assumes standard ERC-20 tokens and ERC-721/1155 NFTs
6. **USD Pricing**: Token values calculated in USD using Etherscan API pricing

### Required API Support

#### Etherscan V2 API Requirements
- ✅ Transaction history with timestamps (all chains)
- ✅ ERC-20 transfer history (all chains)
- ✅ Gas price data (all chains)
- ✅ Token metadata and pricing
- ✅ Rate limiting: 3 requests/second

#### Infrastructure Requirements
- ✅ Next.js 16+ with App Router
- ✅ React 19+
- ✅ TypeScript
- ✅ TanStack React Query for data fetching/caching
- ✅ Recharts for visualizations
- ✅ Framer Motion for animations
- ✅ Supabase for caching (optional)

### Environment Variables

```bash
# Required (already set in production)
ETHERSCAN_API_KEY=your_etherscan_key

# Optional
POSTGRES_URL=your_postgres_url
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key
```

### Removed Dependencies
- ❌ OnchainKit (v1.1.2) - removed entirely
- ❌ Wagmi - removed entirely  
- ❌ External wallet connection SDKs

---

## Conclusion

This specification provides a complete blueprint for building "Onchain Wrapped" - a comprehensive blockchain activity dashboard using Etherscan V2 API exclusively, React, and multi-chain data aggregation. The modular architecture allows for incremental development and easy extension to support additional chains and features in the future.
