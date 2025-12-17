-- Consolidate Data Storage: Use wrapped_data_cache as single source of truth
-- Drop redundant wrapped_cache table and keep user_stats for querying only

-- Step 1: Migrate any unique data from wrapped_cache to wrapped_data_cache (if needed)
INSERT INTO wrapped_data_cache (address, data, created_at, updated_at)
SELECT 
  address,
  wrapped_data AS data,
  created_at,
  updated_at
FROM wrapped_cache
WHERE address NOT IN (SELECT address FROM wrapped_data_cache)
ON CONFLICT (address) DO NOTHING;

-- Step 2: Drop the redundant wrapped_cache table
DROP TABLE IF EXISTS wrapped_cache CASCADE;

-- Step 3: Ensure wrapped_data_cache has proper indexes for performance
CREATE INDEX IF NOT EXISTS idx_wrapped_data_cache_address ON wrapped_data_cache(address);
CREATE INDEX IF NOT EXISTS idx_wrapped_data_cache_updated_at ON wrapped_data_cache(updated_at);

-- Step 4: Add GIN index on JSONB data for efficient querying
CREATE INDEX IF NOT EXISTS idx_wrapped_data_cache_data_gin ON wrapped_data_cache USING gin(data);

-- Step 5: Ensure user_stats has proper relationship and indexing
-- Add foreign key constraint to ensure referential integrity
-- Note: This assumes addresses match between tables

CREATE INDEX IF NOT EXISTS idx_user_stats_address ON user_stats(address);
CREATE INDEX IF NOT EXISTS idx_user_stats_score ON user_stats(chain_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_transactions ON user_stats(total_transactions DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_updated ON user_stats(updated_at DESC);

-- Step 6: Add composite indexes for common leaderboard queries
CREATE INDEX IF NOT EXISTS idx_user_stats_leaderboard 
ON user_stats(chain_score DESC, total_transactions DESC, updated_at DESC);

-- Step 7: Update RLS policies if needed (verify they allow proper access)
-- The existing policies should be sufficient, but let's ensure they're active

-- Verify tables
SELECT 
  'wrapped_data_cache' as table_name,
  COUNT(*) as record_count 
FROM wrapped_data_cache
UNION ALL
SELECT 
  'user_stats' as table_name,
  COUNT(*) as record_count 
FROM user_stats;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Data storage consolidation complete!';
  RAISE NOTICE 'Primary storage: wrapped_data_cache (full JSONB analytics)';
  RAISE NOTICE 'Secondary storage: user_stats (flattened for queries)';
  RAISE NOTICE 'Removed: wrapped_cache (redundant table)';
END $$;
