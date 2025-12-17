-- Add unique constraint to user_stats.address for proper upsert operations
-- This allows using onConflict with the address column

-- First, check if there are any duplicate addresses and remove them
-- Use created_at to keep the oldest record for each address
DELETE FROM public.user_stats
WHERE id IN (
  SELECT id
  FROM (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY address ORDER BY created_at ASC) AS rn
    FROM public.user_stats
  ) t
  WHERE rn > 1
);

-- Drop the existing non-unique index if it exists
DROP INDEX IF EXISTS idx_user_stats_address;

-- Add unique constraint on address column
ALTER TABLE public.user_stats
DROP CONSTRAINT IF EXISTS user_stats_address_unique;

ALTER TABLE public.user_stats
ADD CONSTRAINT user_stats_address_unique UNIQUE (address);

-- Create a unique index to support the constraint and improve query performance
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_stats_address_unique ON public.user_stats(address);
