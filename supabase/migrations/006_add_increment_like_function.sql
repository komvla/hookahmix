-- Create function to increment like count safely
CREATE OR REPLACE FUNCTION app_8506c_increment_like_count(mix_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE app_8506c_mixes
  SET like_count = COALESCE(like_count, 0) + 1
  WHERE id = mix_uuid;
END;
$$ LANGUAGE plpgsql;
