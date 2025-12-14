# Onchain Wrapped - Implementation Guide

## Getting Started

### 1. Choose Your Data Provider

You need to select one blockchain data provider and configure it with an API key. The specification supports multiple options:

#### Option A: Alchemy (Recommended) ⭐
- **Pros**: Comprehensive Base support, excellent SDK, reliable infrastructure, ENS resolution
- **Setup**: Get API key from [Alchemy Dashboard](https://dashboard.alchemy.com/)
- **Env Var**: `ALCHEMY_API_KEY=your_key_here`

#### Option B: GoldRush (Covalent)
- **Pros**: Comprehensive Base support, historical data, good documentation
- **Setup**: Get API key from [GoldRush Dashboard](https://goldrush.dev/)
- **Env Var**: `GOLDRUSH_API_KEY=your_key_here`

#### Option C: Moralis
- **Pros**: Easy to use, good NFT support
- **Setup**: Get API key from [Moralis Dashboard](https://moralis.io/)
- **Env Var**: `MORALIS_API_KEY=your_key_here`

#### Option D: Zerion
- **Pros**: Portfolio and PnL features built-in
- **Setup**: Get API key from [Zerion API](https://zerion.io/api)
- **Env Var**: `ZERION_API_KEY=your_key_here`

### 2. Required Environment Variables

Add these to your Vercel project or `.env.local`:

\`\`\`bash
# OnchainKit (Required - client-side)
NEXT_PUBLIC_ONCHAINKIT_PROJECT_ID=your_project_id
NEXT_PUBLIC_CHAIN_ID=8453

# Data Provider API Keys (Choose ONE - server-side only)
ALCHEMY_API_KEY=your_key  # Recommended
# OR
GOLDRUSH_API_KEY=your_key
# OR
MORALIS_API_KEY=your_key
# OR
ZERION_API_KEY=your_key

# Optional
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wc_id
\`\`\`

### 3. Implementation Steps

The skeleton code has been provided. Here's what needs to be completed:

#### Phase 1: Data Layer (Priority 1)
1. **Complete one data service implementation** (start with Alchemy)
   - Files: `lib/api/alchemy-service.ts`
   - Implement all interface methods
   - Transform API responses to internal types
   - Add error handling and retry logic
   - **Note**: API keys are server-side only and accessed via API routes

2. **Complete one data service implementation** (start with GoldRush)
   - Files: `lib/api/goldrush-service.ts`
   - Implement all interface methods
   - Transform API responses to internal types
   - Add error handling and retry logic
   - **Note**: API keys are server-side only and accessed via API routes

3. **Implement analytics engine**
   - Files: `lib/analytics/wrapped-analytics.ts`
   - Follow algorithms from specification
   - Add unit tests for calculations

#### Phase 2: UI Components (Priority 2)
4. **Create main page and dashboard**
   - Files: `app/page.tsx`, `app/wrapped/[address]/page.tsx`
   - Add wallet connection UI
   - Implement time range selector

5. **Build wrapped sections**
   - Files: `components/wrapped/sections/*`
   - Start with HeroSection and ActivityOverview
   - Add visualizations with Recharts
   - Implement scroll animations

#### Phase 3: Polish (Priority 3)
6. **Add advanced features**
   - Milestone detection
   - Share functionality
   - Performance optimization
   - Error boundaries

### 4. Quick Start Commands

\`\`\`bash
# Install dependencies
npm install

# Add required packages
npm install @coinbase/onchainkit wagmi viem recharts framer-motion

# Run development server
npm run dev

# Build for production
npm run build
\`\`\`

### 5. Testing Your Implementation

1. **Connect wallet** on landing page
2. **View your wrapped** - should redirect to /wrapped/[address]
3. **Check all sections load** - verify data fetching works
4. **Test time ranges** - 2024, Last 12 Months, All Time
5. **Test edge cases** - new wallet, empty data, errors

### 6. Common Issues

**Issue: "No blockchain data service configured"**
- Solution: Add ALCHEMY_API_KEY to environment variables (server-side only, without NEXT_PUBLIC_ prefix)

**Issue: API rate limits**
- Solution: Implement caching layer (see spec section 6)

**Issue: Slow loading**
- Solution: Add loading skeletons, implement progressive data loading

**Issue: Missing token metadata**
- Solution: Use fallback values (see spec section 6.4)

### 7. Next Steps

After basic implementation:
- Add caching with Redis/Vercel KV
- Implement share to social media
- Add multi-chain support
- Create comparison features
- Add export as image/PDF

## File Structure Reference

\`\`\`
app/
├── page.tsx                     # Landing + wallet connect
└── wrapped/[address]/page.tsx   # Main wrapped view

components/wrapped/
├── WrappedDashboard.tsx         # Main container
├── sections/                    # All wrapped sections
└── visualizations/              # Charts and graphs

lib/
├── api/                         # Data fetching layer
│   ├── data-service.interface.ts
│   ├── alchemy-service.ts       # ✅ Complete (primary)
│   ├── goldrush-service.ts      # ✅ Complete (alternative)
│   ├── moralis-service.ts       # ⚠️ Needs implementation
│   └── zerion-service.ts        # ⚠️ Needs implementation
└── analytics/
    └── wrapped-analytics.ts     # ✅ Complete

types/
└── onchain-wrapped.ts           # ✅ Complete
\`\`\`

## Support

For questions or issues:
- Review the main spec: `docs/ONCHAIN_WRAPPED_SPEC.md`
- Check OnchainKit docs: https://docs.base.org/onchainkit
- Check Alchemy docs: https://docs.alchemy.com/
- Review data provider docs (Alchemy/GoldRush/Moralis/Zerion)
