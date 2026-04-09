-- Puzzle Racer Phase 7: Server-side random puzzle selection
--
-- Replaces the deterministic client-side fetch with a Postgres function
-- that uses ORDER BY random() for true randomization on every call.
-- Run this migration against your Supabase project before deploying.

CREATE OR REPLACE FUNCTION get_random_puzzles(
  min_rating integer DEFAULT 1000,
  max_rating integer DEFAULT 1500,
  puzzle_limit integer DEFAULT 75
)
RETURNS SETOF puzzles
LANGUAGE sql
VOLATILE
AS $$
  SELECT *
  FROM puzzles
  WHERE rating >= min_rating
    AND rating <= max_rating
  ORDER BY random()
  LIMIT puzzle_limit;
$$;

GRANT EXECUTE ON FUNCTION get_random_puzzles(integer, integer, integer) TO anon, authenticated;
