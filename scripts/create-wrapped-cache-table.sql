-- Create table to cache wrapped data for faster subsequent queries
CREATE TABLE IF NOT EXISTS wrapped_data_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  address TEXT NOT NULL UNIQUE,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on address for faster lookups
CREATE INDEX IF NOT EXISTS idx_wrapped_cache_address ON wrapped_data_cache(address);

-- Create index on updated_at for cache expiry checks
CREATE INDEX IF NOT EXISTS idx_wrapped_cache_updated ON wrapped_data_cache(updated_at);
