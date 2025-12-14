-- Create function to safely decrement like count
CREATE OR REPLACE FUNCTION decrement_mix_likes(mix_id_param UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE app_8506c_mixes
  SET like_count = GREATEST(0, like_count - 1)
  WHERE id = mix_id_param;
END;
$$;