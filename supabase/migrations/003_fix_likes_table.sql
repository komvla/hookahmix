-- Fix the likes table structure
-- Add missing ip_hash column if it doesn't exist

BEGIN;

-- Check if ip_hash column exists, if not add it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'app_8506c_likes' 
    AND column_name = 'ip_hash'
  ) THEN
    ALTER TABLE app_8506c_likes ADD COLUMN ip_hash TEXT NOT NULL DEFAULT 'unknown';
    
    -- Add unique constraint
    ALTER TABLE app_8506c_likes DROP CONSTRAINT IF EXISTS app_8506c_likes_mix_id_ip_hash_key;
    ALTER TABLE app_8506c_likes ADD CONSTRAINT app_8506c_likes_mix_id_ip_hash_key UNIQUE (mix_id, ip_hash);
    
    -- Create index
    CREATE INDEX IF NOT EXISTS idx_app_8506c_likes_ip_hash ON app_8506c_likes(ip_hash);
  END IF;
END $$;

COMMIT;