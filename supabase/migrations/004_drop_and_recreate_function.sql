-- Drop and recreate the decrement function with correct signature

BEGIN;

-- Drop the existing function
DROP FUNCTION IF EXISTS app_8506c_decrement_like_count(uuid);

-- Recreate with correct parameter name
CREATE OR REPLACE FUNCTION app_8506c_decrement_like_count(mix_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE app_8506c_mixes
  SET like_count = GREATEST(0, like_count - 1)
  WHERE id = mix_uuid;
END;
$$ LANGUAGE plpgsql;

COMMIT;