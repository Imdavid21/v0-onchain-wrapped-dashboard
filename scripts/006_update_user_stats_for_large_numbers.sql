-- Migration to handle large numbers in user_stats table
-- Update column types to support unlimited precision

-- Update numeric columns to support large numbers
ALTER TABLE user_stats
  ALTER COLUMN total_transactions TYPE bigint USING total_transactions::bigint,
  ALTER COLUMN chain_score TYPE integer USING chain_score::integer,
  ALTER COLUMN total_days_active TYPE integer USING total_days_active::integer,
  ALTER COLUMN longest_streak_days TYPE integer USING longest_streak_days::integer,
  ALTER COLUMN most_active_hour TYPE integer USING most_active_hour::integer,
  ALTER COLUMN unique_tokens_interacted TYPE integer USING unique_tokens_interacted::integer,
  ALTER COLUMN total_token_transfers TYPE integer USING total_token_transfers::integer,
  ALTER COLUMN unique_nfts_owned TYPE integer USING unique_nfts_owned::integer,
  ALTER COLUMN unique_collections_owned TYPE integer USING unique_collections_owned::integer,
  ALTER COLUMN total_nft_transfers TYPE integer USING total_nft_transfers::integer,
  ALTER COLUMN most_active_collection_transfers TYPE integer USING most_active_collection_transfers::integer,
  ALTER COLUMN unique_protocols_used TYPE integer USING unique_protocols_used::integer,
  ALTER COLUMN total_defi_interactions TYPE integer USING total_defi_interactions::integer,
  ALTER COLUMN top_protocol_interactions TYPE integer USING top_protocol_interactions::integer,
  ALTER COLUMN unique_wallets_interacted TYPE integer USING unique_wallets_interacted::integer,
  ALTER COLUMN top_recipient_count TYPE integer USING top_recipient_count::integer;

-- Add indexes for better query performance on large datasets
CREATE INDEX IF NOT EXISTS idx_user_stats_total_transactions ON user_stats(total_transactions DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_chain_score ON user_stats(chain_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_address ON user_stats(address);

-- Add comment to document that all stats are aggregated across multiple chains
COMMENT ON TABLE user_stats IS 'Aggregated user statistics across Ethereum, BSC, Base, Polygon, and Arbitrum networks';
COMMENT ON COLUMN user_stats.total_transactions IS 'Total transactions across all supported chains (no limit)';
COMMENT ON COLUMN user_stats.total_value_transferred_usd IS 'Total volume in USD across all chains';
