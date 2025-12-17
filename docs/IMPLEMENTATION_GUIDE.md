# Onchain Wrapped - Implementation Guide

## Getting Started

### 1. Choose Your Data Provider

You need to configure the Coinbase Developer Platform (CDP) as your blockchain data provider:

#### Coinbase Developer Platform (CDP) ⭐
- **Pros**: Official Coinbase integration, native Base support, reliable infrastructure, JSON-RPC API
- **Setup**: Get Client API key from [CDP Portal](https://portal.cdp.coinbase.com/products/onchain-data)
- **Env Vars**: Server-side API keys configured via Vercel dashboard

### 2. Required Environment Variables

Add these to your Vercel project via the Vars section in v0 or Vercel dashboard:

```bash
# Coinbase Developer Platform (Required - SERVER SIDE ONLY)
# Get your Client API Key from: https://portal.cdp.coinbase.com/products/onchain-data
# IMPORTANT: Use server-side only keys (without NEXT_PUBLIC prefix)
CDP_API_KEY_ID=your_cdp_client_api_key

# Optional
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wc_id

# Supabase (Optional - for caching)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

**Note**: OnchainKit and other client-side API keys are configured automatically via integrations.

### 3. Implementation Steps

The skeleton code has been provided. Here's what needs to be completed:

#### Phase 1: Data Layer (Priority 1)
1. **Complete CDP data service implementation**
   - Files: `lib/api/cdp-service.ts`
   - Uses CDP JSON-RPC API (cdp_listAddressTransactions, cdp_listBalances)
   - Transform API responses to internal types
   - Add error handling and retry logic
   - **Note**: API keys are server-side only and accessed via API routes

2. **Implement analytics engine**
   - Files: `lib/analytics/wrapped-analytics.ts`
   - Follow algorithms from specification
   - Add unit tests for calculations

#### Phase 2: UI Components (Priority 2)
3. **Create main page and dashboard**
   - Files: `app/page.tsx`, `app/wrapped/[address]/page.tsx`
   - Add wallet connection UI
   - Implement time range selector

4. **Build wrapped sections**
   - Files: `components/wrapped/sections/*`
   - Start with HeroSection and ActivityOverview
   - Add visualizations with Recharts
   - Implement scroll animations

#### Phase 3: Polish (Priority 3)
5. **Add advanced features**
   - Milestone detection
   - Share functionality
   - Performance optimization
   - Error boundaries

### 4. Quick Start Commands

```bash
# Install dependencies
npm install

# Add required packages
npm install @coinbase/onchainkit @coinbase/cdp-sdk wagmi viem recharts framer-motion

# Run development server
npm run dev

# Build for production
npm run build
```

### 5. Testing Your Implementation

1. **Connect wallet** on landing page
2. **View your wrapped** - should redirect to /wrapped/[address]
3. **Check all sections load** - verify data fetching works
4. **Test time ranges** - 2024, Last 12 Months, All Time
5. **Test edge cases** - new wallet, empty data, errors

### 6. Common Issues

**Issue: "CDP_API_KEY_ID not configured"**
- Solution: Add CDP_API_KEY_ID (Client API Key) to environment variables in the Vars section of the in-chat sidebar
- Get it from: https://portal.cdp.coinbase.com/products/onchain-data
- IMPORTANT: Do NOT use NEXT_PUBLIC prefix - this should be server-side only

**Issue: API rate limits**
- Solution: Implement caching layer (see spec section 6)

**Issue: Slow loading**
- Solution: Add loading skeletons, implement progressive data loading

**Issue: Missing token metadata**
- Solution: Use fallback values (see spec section 6.4)

### 7. Next Steps

After basic implementation:
- Add caching with Supabase or Redis/Vercel KV
- Implement share to social media
- Add multi-chain support
- Create comparison features
- Add export as image/PDF

## File Structure Reference

```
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
│   └── cdp-service.ts           # ✅ Complete (CDP)
└── analytics/
    └── wrapped-analytics.ts     # ✅ Complete

types/
└── onchain-wrapped.ts           # ✅ Complete
```

## Support

For questions or issues:
- Review the main spec: `docs/ONCHAIN_WRAPPED_SPEC.md`
- Check OnchainKit docs: https://onchainkit.xyz
- Check CDP Node docs: https://docs.cdp.coinbase.com/data/node/quickstart
- Check CDP JSON-RPC API: https://docs.cdp.coinbase.com/api-reference/json-rpc-api/wallet-history
