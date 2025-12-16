# Onchain Wrapped Scoring System

## Overview

The Chain Score is a 0-100 point system that evaluates wallet quality based on six key dimensions. The system includes aggressive filtering to prevent gaming and spam manipulation.

## Score Components (100 Total Points)

### 1. Consistency Over Time (25 points)
Rewards consistent activity over burst patterns.

- **Active Days Score** (18 points max): `min(18, log10(days + 1) * 7.2)`
- **Longest Streak Score** (7 points max): `min(7, log10(streak + 1) * 3.5)`

**Example:**
- 30 active days + 10 day streak = ~13 points
- 100 active days + 30 day streak = ~19 points

### 2. Transaction Intent (20 points)
Blocks dust and low-value spam by analyzing transaction quality.

- **Transaction Count** (60% weight): Log-scaled percentile (1000 txs = 90th percentile)
- **Median Transaction Value** (40% weight): Relative to network baseline (0.01 ETH)
- **Hard Cap**: Max 8 points if median tx value < 0.01 ETH

**Example:**
- 100 txs @ $50 median = ~15 points
- 1000 txs @ $5 median = ~12 points (capped)

### 3. Economic Gravity (15 points)
Measures value movement without over-weighting single large transfers.

- **Total Volume Score** (9 points max): Log-scaled ($1M = 90th percentile)
- **Largest Transaction Score** (6 points max): Log-scaled ($100k = 90th percentile)

**Example:**
- $10k volume + $5k largest = ~8 points
- $100k volume + $50k largest = ~13 points

### 4. Protocol Breadth (15 points)
Rewards exploration of diverse DeFi primitives.

- **3 points per unique category** (DEX, Lending, NFT Marketplace, etc.)
- **Max 15 points** (5+ categories)

**Example:**
- Used 1 DEX only = 3 points
- Used DEX + Lending + NFT + Bridge = 12 points

### 5. Network Cost Contribution (15 points)
Spam is gas-inefficient; rewards productive gas usage.

- **Gas Spent Score** (9 points max): Log-scaled ($1000 gas = 90th percentile)
- **Gas Efficiency Score** (6 points max): Volume per unit gas

**Example:**
- $100 gas, $10k volume = ~11 points
- $1000 gas, $1M volume = ~14 points

### 6. Social Graph Reality (10 points)
Humans build recurring relationships; bots don't.

- **Unique Wallets Score** (10 points max): Log-scaled (100 wallets = 90th percentile)
- **Concentration Penalty**: -50% if >60% interactions with same address

**Example:**
- 50 unique wallets, distributed = ~8 points
- 20 unique wallets, 70% to one = ~3 points

## Pre-Filters (Applied Before Scoring)

### 1. Wallet Age Floor
- **< 30 days old**: Final score capped at 20/100 (80% penalty)
- **Rationale**: Prevents fresh wallet farming

### 2. Concentration Penalty
- **Single protocol >70% of activity**: 25% score reduction
- **Single token >70% of activity**: 25% score reduction
- **Rationale**: Real users diversify

### 3. Wash Spam Filter
- **Low value + high volume**: 40% score reduction
- **Trigger**: Avg tx < $0.0125 (0.005 ETH) AND txs > 50
- **Rationale**: Filters dust spam attacks

## Stabilizers (Applied After Scoring)

### Inactivity Decay
- **Starts after 30 days** of no activity
- **Max 15% reduction** over 365 days
- **Formula**: Linear decay up to 15%

**Example:**
- 60 days inactive = ~1.2% reduction
- 200 days inactive = ~7% reduction

## Final Score Calculation

```
Raw Score = Sum of 6 component scores (0-100)
Final Score = Raw Score × Wallet Age Penalty × Concentration Penalty × Wash Spam Penalty × Inactivity Decay
Final Score = Clamped to 0-100 and rounded
```

## Skill Level Classification

Based on final score:

- **LEGEND** (90-100): Top 1% - Exceptional on-chain activity
- **MASTER** (80-89): Top 5% - Advanced DeFi user
- **EXPERT** (70-79): Top 10% - Very experienced
- **SKILLED** (60-69): Top 25% - Competent user
- **PROFICIENT** (50-59): Top 40% - Regular activity
- **INTERMEDIATE** (40-49): Top 60% - Learning phase
- **BEGINNER** (30-39): Active newcomer
- **NOVICE** (20-29): Limited activity
- **LEARNING** (10-19): Just starting
- **OBSERVER** (0-9): Minimal activity

## Ranking Logic

Leaderboard sorted by:
1. **Score** (descending)
2. **Created At** (ascending - tiebreaker for same score)

This ensures:
- Higher scores rank higher
- Earlier achievements break ties
- No gaming through re-submissions

## Anti-Gaming Measures

1. **Log Scaling**: Prevents linear farming (10,000 txs ≠ 100× better than 100 txs)
2. **Value Checks**: Transaction value matters, not just count
3. **Diversity Requirements**: Must use multiple protocols/tokens
4. **Efficiency Metrics**: Spammy behavior is penalized
5. **Time Requirements**: New wallets capped regardless of activity
6. **Concentration Penalties**: Over-reliance on single protocol/token punished

## Example Scores

### High-Quality User (Score: 85)
- 150 active days, 45 day streak = 22/25
- 500 txs @ $100 median = 18/20
- $250k volume, $50k largest = 13/15
- 5 DeFi categories = 15/15
- $500 gas, great efficiency = 12/15
- 80 unique wallets = 9/10
- **No penalties applied**

### Spam Account (Score: 12)
- 90 active days, 30 day streak = 20/25
- 2000 txs @ $0.001 median = 8/20 (capped)
- $2k volume, $500 largest = 5/15
- 1 DeFi category = 3/15
- $10 gas, poor efficiency = 4/15
- 10 unique wallets = 5/10
- **Raw: 45 → After 0.6 wash penalty → Final: 27 → After < 30 day wallet penalty → Final: 12**

## Network Baselines (Base Network)

- **P10 Transaction Value**: 0.001 ETH (~$2.50)
- **P20 Transaction Value**: 0.01 ETH (~$25)
- **P75 Transaction Count**: 50 transactions
- **P10 Median Value**: 0.005 ETH (~$12.50)

These percentiles are calibrated specifically for Base network's transaction distribution.
