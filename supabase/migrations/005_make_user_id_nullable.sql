-- Make user_id nullable to allow anonymous likes
ALTER TABLE app_8506c_likes 
ALTER COLUMN user_id DROP NOT NULL;

-- Add a check constraint to ensure either user_id or ip_hash is present
ALTER TABLE app_8506c_likes 
ADD CONSTRAINT user_id_or_ip_hash_required 
CHECK (user_id IS NOT NULL OR ip_hash IS NOT NULL);

-- Update the unique constraint to handle both authenticated and anonymous users
-- Drop the old constraint if it exists
ALTER TABLE app_8506c_likes 
DROP CONSTRAINT IF EXISTS app_8506c_likes_mix_id_user_id_key;

ALTER TABLE app_8506c_likes 
DROP CONSTRAINT IF EXISTS app_8506c_likes_mix_id_ip_hash_key;

-- Create a unique index for authenticated users (user_id + mix_id)
CREATE UNIQUE INDEX IF NOT EXISTS app_8506c_likes_user_mix_unique 
ON app_8506c_likes(mix_id, user_id) 
WHERE user_id IS NOT NULL;

-- Create a unique index for anonymous users (ip_hash + mix_id)
CREATE UNIQUE INDEX IF NOT EXISTS app_8506c_likes_ip_mix_unique 
ON app_8506c_likes(mix_id, ip_hash) 
WHERE user_id IS NULL;