-- Create wrapped_cache table to store cached wrapped data for addresses
CREATE TABLE IF NOT EXISTS public.wrapped_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  address TEXT NOT NULL UNIQUE,
  basename TEXT,
  wrapped_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on address for faster lookups
CREATE INDEX IF NOT EXISTS idx_wrapped_cache_address ON public.wrapped_cache(address);

-- Create index on updated_at for cache invalidation queries
CREATE INDEX IF NOT EXISTS idx_wrapped_cache_updated_at ON public.wrapped_cache(updated_at);

-- Enable RLS
ALTER TABLE public.wrapped_cache ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read cached data (public leaderboard)
CREATE POLICY "wrapped_cache_select_all" ON public.wrapped_cache
  FOR SELECT
  USING (true);

-- Allow server to insert/update cached data
CREATE POLICY "wrapped_cache_insert_all" ON public.wrapped_cache
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "wrapped_cache_update_all" ON public.wrapped_cache
  FOR UPDATE
  USING (true);
