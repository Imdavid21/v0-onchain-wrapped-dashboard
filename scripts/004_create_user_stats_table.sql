-- Create comprehensive user_stats table to record all incoming stats, scores, and analytics
CREATE TABLE IF NOT EXISTS public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  address TEXT NOT NULL,
  basename TEXT,
  
  -- Score and Level
  chain_score INTEGER DEFAULT 0,
  skill_level TEXT,
  
  -- Transaction Stats
  total_transactions INTEGER DEFAULT 0,
  total_value_transferred_usd TEXT,
  largest_transaction_value_usd TEXT,
  largest_transaction_hash TEXT,
  first_transaction_date TIMESTAMP WITH TIME ZONE,
  last_transaction_date TIMESTAMP WITH TIME ZONE,
  most_active_hour INTEGER,
  most_active_day_of_week TEXT,
  
  -- Activity Stats
  total_days_active INTEGER DEFAULT 0,
  longest_streak_days INTEGER DEFAULT 0,
  total_gas_spent_usd TEXT,
  average_gas_price_gwei TEXT,
  
  -- Token Stats
  unique_tokens_interacted INTEGER DEFAULT 0,
  top_token_name TEXT,
  top_token_symbol TEXT,
  top_token_value_usd TEXT,
  total_token_transfers INTEGER DEFAULT 0,
  
  -- NFT Stats
  unique_nfts_owned INTEGER DEFAULT 0,
  unique_collections_owned INTEGER DEFAULT 0,
  total_nft_transfers INTEGER DEFAULT 0,
  most_active_collection_name TEXT,
  most_active_collection_transfers INTEGER DEFAULT 0,
  
  -- DeFi Stats
  unique_protocols_used INTEGER DEFAULT 0,
  total_defi_interactions INTEGER DEFAULT 0,
  top_protocol_name TEXT,
  top_protocol_category TEXT,
  top_protocol_interactions INTEGER DEFAULT 0,
  
  -- Social Stats
  unique_wallets_interacted INTEGER DEFAULT 0,
  top_recipient_address TEXT,
  top_recipient_count INTEGER DEFAULT 0,
  
  -- Full JSON data for detailed queries
  full_analytics_data JSONB,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_user_stats_address ON public.user_stats(address);
CREATE INDEX IF NOT EXISTS idx_user_stats_chain_score ON public.user_stats(chain_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_skill_level ON public.user_stats(skill_level);
CREATE INDEX IF NOT EXISTS idx_user_stats_updated_at ON public.user_stats(updated_at DESC);

-- Create composite index for leaderboard queries
CREATE INDEX IF NOT EXISTS idx_user_stats_leaderboard ON public.user_stats(chain_score DESC, total_transactions DESC);

-- Enable RLS
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read stats (public leaderboard)
CREATE POLICY "user_stats_select_all" ON public.user_stats
  FOR SELECT
  USING (true);

-- Allow server to insert/update stats
CREATE POLICY "user_stats_insert_all" ON public.user_stats
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "user_stats_update_all" ON public.user_stats
  FOR UPDATE
  USING (true);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_stats_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER user_stats_updated_at_trigger
  BEFORE UPDATE ON public.user_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_user_stats_updated_at();
