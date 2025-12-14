# Onchain Wrapped - Technical Specification

## Overview
A Spotify Wrapped-style dashboard that summarizes a user's blockchain activity on Base chain over a chosen time period.

---

## 1. Data Model (TypeScript Types/Interfaces)

\`\`\`typescript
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
\`\`\`

---

## 2. Data Sources / API Hooks / SDK Calls

### OnchainKit Integration
\`\`\`typescript
import { OnchainKitProvider } from '@coinbase/onchainkit';
import { ConnectWallet, Wallet } from '@coinbase/onchainkit/wallet';
import { useAccount } from 'wagmi';
\`\`\`

### Data Provider APIs (Choose One or Combine)

#### Option 1: Alchemy - Recommended
\`\`\`typescript
// Using Alchemy SDK
import { Alchemy, Network } from 'alchemy-sdk';

const settings = {
  apiKey: process.env.ALCHEMY_API_KEY,
  network: Network.BASE_MAINNET,
};

const alchemy = new Alchemy(settings);

// Methods:
// - alchemy.core.getAssetTransfers() - Transaction history
// - alchemy.core.getTokenBalances() - Token balances
// - alchemy.core.getTokenMetadata() - Token metadata
// - alchemy.nft.getNftsForOwner() - NFT ownership
// - alchemy.nft.getTransfersForOwner() - NFT transfers
// - alchemy.core.lookupAddress() - ENS resolution
\`\`\`

#### Option 2: GoldRush (Covalent)
\`\`\`typescript
// Using GoldRush REST API
const BASE_CHAIN_ID = 8453; // Base Mainnet
const GOLDRUSH_API_KEY = process.env.GOLDRUSH_API_KEY;

// Endpoints:
// - GET /v1/{chain_id}/address/{address}/transactions_v3/
// - GET /v1/{chain_id}/address/{address}/balances_v2/
// - GET /v1/{chain_id}/address/{address}/portfolio_v2/
// - GET /v1/{chain_id}/address/{address}/transfers_v2/
// - GET /v1/chains/{chain_id}/token/{contract_address}/nft_metadata/{token_id}/
\`\`\`

#### Option 3: Moralis API
\`\`\`typescript
const MORALIS_API_KEY = process.env.MORALIS_API_KEY;

// Endpoints:
// - Moralis.EvmApi.transaction.getWalletTransactions()
// - Moralis.EvmApi.token.getWalletTokenBalances()
// - Moralis.EvmApi.nft.getWalletNFTs()
\`\`\`

#### Option 4: Zerion API
\`\`\`typescript
const ZERION_API_KEY = process.env.ZERION_API_KEY;

// REST API for wallet portfolio, transactions, PnL
// - GET /wallets/{address}/portfolio
// - GET /wallets/{address}/transactions
// - GET /wallets/{address}/pnl
\`\`\`

### Custom Hooks Architecture
\`\`\`typescript
// hooks/useOnchainWrapped.ts
export function useOnchainWrapped(
  address: string,
  timeRange: TimeRange
): {
  data: OnchainWrappedData | null;
  loading: boolean;
  error: Error | null;
}

// hooks/useTransactionHistory.ts
export function useTransactionHistory(address: string, startDate: Date, endDate: Date)

// hooks/useTokenAnalytics.ts
export function useTokenAnalytics(address: string, transactions: WalletTransaction[])

// hooks/useNFTAnalytics.ts
export function useNFTAnalytics(address: string)

// hooks/useDeFiAnalytics.ts
export function useDeFiAnalytics(address: string, transactions: WalletTransaction[])

// hooks/useGasAnalytics.ts
export function useGasAnalytics(transactions: WalletTransaction[])
\`\`\`

### Data Fetching Strategy
\`\`\`typescript
// lib/api/blockchain-data.ts
export class BlockchainDataService {
  async getTransactions(address: string, fromBlock: number, toBlock: number): Promise<WalletTransaction[]>
  async getTokenBalances(address: string): Promise<TokenBalance[]>
  async getNFTBalances(address: string): Promise<NFTBalance[]>
  async getTokenTransfers(address: string, startDate: Date, endDate: Date): Promise<TokenTransfer[]>
  async getNFTTransfers(address: string, startDate: Date, endDate: Date): Promise<NFTTransfer[]>
  async getENSName(address: string): Promise<string | null>
  async getBasename(address: string): Promise<string | null>
}

// lib/analytics/compute-wrapped.ts
export class WrappedAnalytics {
  computeSummary(data: RawBlockchainData): ActivitySummary
  computeTransactionAnalytics(transactions: WalletTransaction[]): TransactionAnalytics
  computeTokenAnalytics(transfers: TokenTransfer[]): TokenAnalytics
  computeNFTAnalytics(nftTransfers: NFTTransfer[]): NFTAnalytics
  computeDeFiAnalytics(transactions: WalletTransaction[]): DeFiAnalytics
  computeMilestones(data: OnchainWrappedData): Milestone[]
}
\`\`\`

---

## 3. Component / Page Structure

\`\`\`
app/
├── page.tsx                          # Landing page with wallet connect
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
│   ├── blockchain-data.ts           # API client
│   └── cache.ts                     # Response caching
├── analytics/
│   ├── compute-wrapped.ts           # Analytics engine
│   ├── milestones.ts                # Milestone detection
│   └── scoring.ts                   # Engagement scoring
└── utils/
    ├── formatters.ts                # Number/date formatters
    └── constants.ts                 # Chain configs, colors
\`\`\`

### Key Component Architecture

\`\`\`typescript
// app/page.tsx - Landing Page
- Hero with "Connect Wallet to See Your Wrapped"
- ConnectWallet from OnchainKit
- Example previews / demo wrapped
- Time range selector (2024, Last 12 Months, All Time)
- Redirect to /wrapped/[address] on connect

// app/wrapped/[address]/page.tsx
- Server component that validates address
- Renders <WrappedDashboard address={address} />

// components/wrapped/WrappedDashboard.tsx
- Uses useOnchainWrapped hook
- Loading state with skeleton
- Error boundary
- Scroll-reveal animations for sections
- Section navigation/progress indicator
\`\`\`

---

## 4. Sample UI Outline

### Page Flow (Vertical Scroll with Reveal Animations)

#### Section 1: Hero / Welcome
\`\`\`
┌─────────────────────────────────────────┐
│         YOUR 2024 ONCHAIN WRAPPED       │
│                                         │
│          [Wallet Avatar]                │
│        vitalik.eth (0x1234...)         │
│                                         │
│    You've been onchain for 287 days    │
└─────────────────────────────────────────┘
\`\`\`

#### Section 2: Activity Overview
\`\`\`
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
\`\`\`

#### Section 3: Transaction Timeline
\`\`\`
┌─────────────────────────────────────────┐
│         WHEN YOU WERE ONCHAIN           │
│                                         │
│  [Bar Chart: Transactions by Month]    │
│                                         │
│  Peak Activity: September (82 txs)     │
│  Longest Streak: 15 days               │
└─────────────────────────────────────────┘
\`\`\`

#### Section 4: Gas Report
\`\`\`
┌─────────────────────────────────────────┐
│           GAS REPORT                    │
│                                         │
│  You spent $1,234.56 on gas             │
│  Average: $3.61 per transaction         │
│                                         │
│  You were a gas optimizer! 💚           │
│  Below average gas prices used          │
└─────────────────────────────────────────┘
\`\`\`

#### Section 5: Token Insights
\`\`\`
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
\`\`\`

#### Section 6: NFT Gallery
\`\`\`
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
\`\`\`

#### Section 7: DeFi Activity
\`\`\`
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
\`\`\`

#### Section 8: Social Graph
\`\`\`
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
\`\`\`

#### Section 9: Milestones
\`\`\`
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
\`\`\`

#### Section 10: Grand Finale
\`\`\`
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
\`\`\`

---

## 5. Workflow / Algorithm Specification

### Data Pipeline

\`\`\`typescript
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
\`\`\`

---

## 6. Edge Cases & Limitations

### Handling Edge Cases

#### 1. **Zero Activity / New Wallet**
\`\`\`typescript
if (transactions.length === 0) {
  return {
    type: 'empty_state',
    message: "Your onchain journey hasn't started yet!",
    cta: "Make your first transaction to see your Wrapped next year"
  };
}
\`\`\`

#### 2. **Whale Wallets (1M+ transactions)**
\`\`\`typescript
// Implement pagination and sampling
const MAX_TRANSACTIONS = 100_000;
if (estimatedTxCount > MAX_TRANSACTIONS) {
  // Sample every Nth transaction
  const samplingRate = Math.ceil(estimatedTxCount / MAX_TRANSACTIONS);
  transactions = sampleTransactions(allTransactions, samplingRate);
  
  // Show disclaimer
  disclaimer = "Analysis based on representative sample of transactions";
}
\`\`\`

#### 3. **Privacy-Conscious Users**
\`\`\`typescript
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
\`\`\`

#### 4. **Missing Token Metadata**
\`\`\`typescript
// Fallback for unknown tokens
if (!token.symbol) {
  token.symbol = `Token ${token.address.slice(0, 6)}`;
  token.name = 'Unknown Token';
  token.imageUrl = '/placeholder-token.svg';
}
\`\`\`

#### 5. **Failed API Calls**
\`\`\`typescript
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
\`\`\`

#### 6. **Contract Wallets / Multisigs**
\`\`\`typescript
// Detect contract wallets
const isContract = await checkIfContract(address);

if (isContract) {
  // Adjust analytics (different patterns than EOAs)
  // May have automated transactions, higher gas usage
  disclaimer = "Contract wallet detected - metrics may differ from typical usage";
}
\`\`\`

#### 7. **Token Price Data Unavailable**
\`\`\`typescript
// If USD prices unavailable for historical dates
if (!historicalPrice) {
  // Use current price with disclaimer, or
  // Show metrics in native token amounts only
  showInTokenAmounts = true;
}
\`\`\`

#### 8. **Rate Limiting**
\`\`\`typescript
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
\`\`\`

#### 9. **Spam Tokens / NFTs**
\`\`\`typescript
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
\`\`\`

#### 10. **Cross-Chain Activity**
\`\`\`typescript
// Base-only vs multi-chain
if (userWantsMultiChain) {
  // Fetch data from multiple chains
  // Aggregate metrics across chains
  const chains = [base, ethereum, optimism];
  const allData = await Promise.all(
    chains.map(chain => fetchWrappedData(address, chain))
  );
  
  // Merge and aggregate
  return mergeChainData(allData);
}
\`\`\`

### Performance Optimizations

1. **Lazy Loading**: Load sections progressively as user scrolls
2. **Server-Side Computation**: Pre-compute analytics on server
3. **Incremental Updates**: Cache partial results, only fetch new data
4. **Web Workers**: Offload heavy computations to workers
5. **Image Optimization**: Use Next.js Image component for NFT images

---

## 7. Assumptions & Requirements

### Assumptions

1. **Wallet Connection**: User must connect wallet via OnchainKit/Wagmi
2. **Base Chain Focus**: Primary support for Base Mainnet (chain ID 8453)
3. **Public Data**: Only public blockchain data is analyzed (no private data)
4. **Time Zones**: All timestamps in UTC, converted to user's local time
5. **ERC Standards**: Assumes standard ERC-20 tokens and ERC-721/1155 NFTs
6. **USD Pricing**: Token values calculated in USD using market prices

### Required API Support

#### OnchainKit Requirements
- ✅ `OnchainKitProvider` with Base chain config
- ✅ `<Wallet />` component for connection
- ✅ `useAccount()` hook from Wagmi for address

#### Data API Requirements (Choose One Provider)
Provider must support:
- ✅ Wallet transaction history with timestamps
- ✅ Token balances (ERC-20)
- ✅ Token transfer history
- ✅ NFT balances (ERC-721/1155)
- ✅ NFT transfer history
- ✅ Historical USD prices for tokens
- ✅ Gas price data
- ❓ ENS/Basename resolution (optional, enhance UX)
- ❓ Contract metadata (optional, for protocol detection)

#### Infrastructure Requirements
- ✅ Next.js 14+ with App Router
- ✅ React 18+
- ✅ TypeScript
- ✅ Wagmi for wallet hooks
- ✅ Recharts or similar for visualizations
- ✅ Framer Motion or similar for animations
- ❓ Redis/KV for caching (optional, improve performance)

### User Permissions

1. **Wallet Connection**: User must approve wallet connection
2. **Address Access**: Public address used for querying blockchain data
3. **No Signing Required**: Read-only operations, no transaction signing
4. **Privacy**: User can opt-out of sharing or exporting their Wrapped

### Supported Chains

**Primary**: Base Mainnet (8453)

**Future Support**:
- Ethereum Mainnet
- Optimism
- Arbitrum
- Other EVM chains

### Environment Variables

\`\`\`bash
# Required
NEXT_PUBLIC_ONCHAINKIT_PROJECT_ID=your_project_id
NEXT_PUBLIC_CHAIN_ID=8453

# Data Provider (Choose One - server-side only)
ALCHEMY_API_KEY=your_alchemy_key  # Recommended
# OR
GOLDRUSH_API_KEY=your_goldrush_key
# OR
MORALIS_API_KEY=your_moralis_key
# OR
ZERION_API_KEY=your_zerion_key

# Optional
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wc_project_id
\`\`\`

### Technical Constraints

1. **API Rate Limits**: Must implement caching and rate limit handling
2. **Load Time**: Target < 5 seconds for initial data load
3. **Mobile Responsive**: Must work on mobile devices
4. **Browser Support**: Modern browsers (Chrome, Firefox, Safari, Edge)
5. **Data Freshness**: Acceptable lag: up to 24 hours for cached data

### Accessibility Requirements

- ✅ WCAG 2.1 AA compliance
- ✅ Keyboard navigation
- ✅ Screen reader support
- ✅ High contrast mode
- ✅ Reduced motion preference

---

## Implementation Priority

### Phase 1: MVP (Week 1-2)
- [ ] Basic wallet connection
- [ ] Transaction count and gas metrics
- [ ] Simple time range selection (2024, All Time)
- [ ] Token top 5 list
- [ ] Basic UI with 3-4 sections

### Phase 2: Enhanced Analytics (Week 3-4)
- [ ] NFT analytics
- [ ] DeFi protocol detection
- [ ] Charts and visualizations
- [ ] Milestone detection
- [ ] Full Wrapped flow (all sections)

### Phase 3: Polish (Week 5-6)
- [ ] Animations and transitions
- [ ] Share functionality
- [ ] Performance optimization
- [ ] Error handling and edge cases
- [ ] Mobile optimization

### Phase 4: Advanced Features (Future)
- [ ] Multi-chain support
- [ ] Historical comparison (2023 vs 2024)
- [ ] Social features (compare with friends)
- [ ] Export as PDF/image
- [ ] Embed Wrapped on external sites

---

## Conclusion

This specification provides a complete blueprint for building "Onchain Wrapped" - a comprehensive blockchain activity dashboard using OnchainKit, React, and Base chain data APIs. The modular architecture allows for incremental development and easy extension to support additional chains and features in the future.
