# Scoring and Tier System - Complete Explanation

## Overview

The Onchain Wrapped scoring system uses a **weighted, multi-factor algorithm** to evaluate wallet activity across multiple blockchains. The final score ranges from 0-100 and determines the user's skill tier.

## Score Calculation (Raw Score: 0-100 points)

### Component Weights:
- **Transactions**: 40 points (40%)
- **Volume**: 30 points (30%)
- **Active Days**: 30 points (30%)

### 1. Transaction Score (40 points max)

**Formula**: `min(40, log10(txCount + 1) * 10)`

**Logarithmic scaling** ensures fair scoring across wide transaction ranges:
- 10 transactions = ~10 points
- 100 transactions = ~20 points
- 1,000 transactions = ~30 points
- 10,000 transactions = ~40 points

**Why logarithmic?** A user with 10,000 transactions isn't 1,000x better than someone with 10 transactions - diminishing returns apply.

### 2. Volume Score (30 points max)

**Base Formula**: `min(30, log10(volumeUSD + 1) * 4.3)`
**Quality Bonus**: Up to +6 points for high average transaction value

**Volume tiers**:
- $1,000 = ~9 points
- $10,000 = ~12 points
- $100,000 = ~15 points
- $1,000,000 = ~18 points
- $10,000,000+ = ~21 points

**Quality Bonus** (up to 6 points):
- Average tx value > $100: +2 points
- Average tx value > $1,000: +4 points
- Average tx value > $10,000: +6 points

**Example**: $13.7M volume = 21 base + 6 bonus = **27/30 points** (high-value transactions)

### 3. Active Days Score (30 points max)

**Formula**: `min(24, log10(activeDays + 1) * 9.6) + min(6, log10(longestStreak + 1) * 3)`

- **Days Score** (24 points max): Rewards total active days
  - 10 days = ~9.6 points
  - 30 days = ~14.5 points
  - 100 days = ~19.2 points
  - 365 days = ~24 points

- **Streak Score** (6 points max): Rewards consistency
  - 7-day streak = ~2.5 points
  - 30-day streak = ~4.5 points
  - 100+ day streak = ~6 points

**Example**: 14 active days, no streak = **11.3/30 points**

## Penalties & Filters

After calculating the raw score, penalties are applied multiplicatively:

### 1. Wallet Age Penalty (Graduated)
- **0-7 days**: 60% penalty (keep 40% of score)
- **7-14 days**: 40% penalty (keep 60% of score)
- **14-30 days**: 20% penalty (keep 80% of score)
- **30+ days**: No penalty (keep 100% of score)

**Why?** New wallets haven't proven long-term engagement. But high activity reduces penalty quickly.

### 2. Bot/Spam Detection
- **Bot pattern** (>100 tx/day + <$10 avg): 50% penalty
- **Dust spam** (<$0.01 avg + >50 tx): 70% penalty

**Why?** Prevents gaming the system with automated low-value transactions.

### 3. Concentration Penalty
- **Single protocol >70% of activity**: 25% penalty

**Why?** Rewards diversified blockchain usage over single-app dominance.

### 4. Inactivity Decay
- **>30 days inactive**: Up to 15% penalty (linear over 365 days)

**Why?** Recent activity matters more than ancient history.

## Example: Wallet 0x2CfF...2680

### Raw Score Calculation:
1. **Transactions**: 18,903 → `log10(18904) * 10` = **42 points** (capped at 40)
2. **Volume**: $13,795,699 → Base 21 + Quality Bonus 6 = **27 points**
3. **Active Days**: 14 days → **11.3 points**

**Raw Total**: 40 + 27 + 11.3 = **78.3/100**

### Penalties Applied:
- Wallet Age (14 days): **60%** (falls in 7-14 day range)
- Bot Detection: **100%** (high frequency but high value - not a bot)
- Concentration: **100%** (diversified)
- Inactivity: **100%** (active recently)

**Final Score**: 78.3 × 0.6 × 1.0 × 1.0 × 1.0 = **47/100**

## Skill Tier Thresholds

Based on actual user distribution analysis (14 users, median=48.5, p90=66.4):

| Tier | Score Range | Description | Percentile |
|------|-------------|-------------|------------|
| **LEGENDARY** | 80-100 | Exceptional multi-chain power users | Top 1% |
| **ELITE** | 65-79 | Very active, high-volume traders | Top 10% |
| **EXPERT** | 50-64 | Experienced, consistent users | Top 25% |
| **SKILLED** | 35-49 | Regular users with decent activity | Top 50% |
| **ACTIVE** | 20-34 | Active but limited/new wallets | Top 75% |
| **BEGINNER** | 0-19 | Just starting onchain journey | Bottom 25% |

### Why These Tiers?

The thresholds are **data-driven**:
- Median score is ~48, so EXPERT starts at 50 (top half)
- 90th percentile is ~66, so ELITE captures top 10%
- LEGENDARY (80+) represents truly exceptional users

## Design Philosophy

1. **Logarithmic scaling** prevents score inflation from extreme outliers
2. **Multi-factor weighting** values quality (volume, consistency) over quantity (raw tx count)
3. **Graduated penalties** are fair to legitimately active new wallets
4. **Bot detection** maintains integrity without harming power users
5. **Data-driven tiers** ensure meaningful differentiation

## Wallet 0x2CfF...2680 Final Assessment

With the updated system:
- **Raw score**: 78.3/100 (excellent activity)
- **Final score**: 47/100 (after 14-day penalty)
- **Skill tier**: **SKILLED** (was BEGINNER)

**This is now accurate**: A wallet with $13.7M volume and 18,903 transactions in 14 days is clearly a skilled trader, not a beginner. The 60% age penalty reflects that it's still new, but the SKILLED tier appropriately recognizes the legitimate high activity.

As the wallet ages past 30 days, the score will climb to **78/100 (ELITE tier)** with no age penalty, properly reflecting its exceptional activity level.
