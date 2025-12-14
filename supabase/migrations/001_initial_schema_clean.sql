-- HookahMix Database Schema with app_8506c_ prefix
-- This migration creates all tables, indexes, RLS policies, and functions
-- Safe to run multiple times (uses IF NOT EXISTS)

BEGIN;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_profiles_username') THEN
    CREATE INDEX idx_app_8506c_profiles_username ON app_8506c_profiles(username);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_profiles_created_at') THEN
    CREATE INDEX idx_app_8506c_profiles_created_at ON app_8506c_profiles(created_at DESC);
  END IF;
END $$;

-- ============================================================================
-- 2. CATEGORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_categories_name') THEN
    CREATE INDEX idx_app_8506c_categories_name ON app_8506c_categories(name);
  END IF;
END $$;

-- ============================================================================
-- 3. TAGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_tags_name') THEN
    CREATE INDEX idx_app_8506c_tags_name ON app_8506c_tags(name);
  END IF;
END $$;

-- ============================================================================
-- 4. TOBACCOS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_tobaccos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  flavor_profile TEXT NOT NULL,
  nicotine_content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_tobaccos_name') THEN
    CREATE INDEX idx_app_8506c_tobaccos_name ON app_8506c_tobaccos(name);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_tobaccos_brand') THEN
    CREATE INDEX idx_app_8506c_tobaccos_brand ON app_8506c_tobaccos(brand);
  END IF;
END $$;

-- ============================================================================
-- 5. MIXES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_mixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES app_8506c_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES app_8506c_categories(id) ON DELETE SET NULL,
  like_count INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mixes_profile_id') THEN
    CREATE INDEX idx_app_8506c_mixes_profile_id ON app_8506c_mixes(profile_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mixes_category_id') THEN
    CREATE INDEX idx_app_8506c_mixes_category_id ON app_8506c_mixes(category_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mixes_created_at') THEN
    CREATE INDEX idx_app_8506c_mixes_created_at ON app_8506c_mixes(created_at DESC);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mixes_like_count') THEN
    CREATE INDEX idx_app_8506c_mixes_like_count ON app_8506c_mixes(like_count DESC);
  END IF;
END $$;

-- ============================================================================
-- 6. MIX_TOBACCOS TABLE (Many-to-Many)
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_mix_tobaccos (
  mix_id UUID REFERENCES app_8506c_mixes(id) ON DELETE CASCADE NOT NULL,
  tobacco_id UUID REFERENCES app_8506c_tobaccos(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY (mix_id, tobacco_id)
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mix_tobaccos_mix_id') THEN
    CREATE INDEX idx_app_8506c_mix_tobaccos_mix_id ON app_8506c_mix_tobaccos(mix_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mix_tobaccos_tobacco_id') THEN
    CREATE INDEX idx_app_8506c_mix_tobaccos_tobacco_id ON app_8506c_mix_tobaccos(tobacco_id);
  END IF;
END $$;

-- ============================================================================
-- 7. MIX_TAGS TABLE (Many-to-Many)
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_mix_tags (
  mix_id UUID REFERENCES app_8506c_mixes(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES app_8506c_tags(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY (mix_id, tag_id)
);

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mix_tags_mix_id') THEN
    CREATE INDEX idx_app_8506c_mix_tags_mix_id ON app_8506c_mix_tags(mix_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_mix_tags_tag_id') THEN
    CREATE INDEX idx_app_8506c_mix_tags_tag_id ON app_8506c_mix_tags(tag_id);
  END IF;
END $$;

-- ============================================================================
-- 8. LIKES TABLE (IP-based)
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_8506c_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mix_id UUID REFERENCES app_8506c_mixes(id) ON DELETE CASCADE NOT NULL,
  user_id TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT user_id_or_ip_hash_required CHECK (user_id IS NOT NULL OR ip_hash IS NOT NULL)
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_likes_mix_id') THEN
    CREATE INDEX idx_app_8506c_likes_mix_id ON app_8506c_likes(mix_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_likes_created_at') THEN
    CREATE INDEX idx_app_8506c_likes_created_at ON app_8506c_likes(created_at DESC);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_app_8506c_likes_ip_hash') THEN
    CREATE INDEX idx_app_8506c_likes_ip_hash ON app_8506c_likes(ip_hash);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'app_8506c_likes_user_mix_unique') THEN
    CREATE UNIQUE INDEX app_8506c_likes_user_mix_unique
    ON app_8506c_likes(mix_id, user_id)
    WHERE user_id IS NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'app_8506c_likes_ip_mix_unique') THEN
    CREATE UNIQUE INDEX app_8506c_likes_ip_mix_unique
    ON app_8506c_likes(mix_id, ip_hash)
    WHERE user_id IS NULL;
  END IF;
END $$;

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Profiles: Public read
ALTER TABLE app_8506c_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_profiles" ON app_8506c_profiles;
CREATE POLICY "allow_public_read_profiles" ON app_8506c_profiles FOR SELECT USING (true);

-- Categories: Public read
ALTER TABLE app_8506c_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_categories" ON app_8506c_categories;
CREATE POLICY "allow_public_read_categories" ON app_8506c_categories FOR SELECT USING (true);

-- Tags: Public read
ALTER TABLE app_8506c_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_tags" ON app_8506c_tags;
CREATE POLICY "allow_public_read_tags" ON app_8506c_tags FOR SELECT USING (true);

-- Tobaccos: Public read
ALTER TABLE app_8506c_tobaccos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_tobaccos" ON app_8506c_tobaccos;
CREATE POLICY "allow_public_read_tobaccos" ON app_8506c_tobaccos FOR SELECT USING (true);

-- Mixes: Public read
ALTER TABLE app_8506c_mixes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mixes" ON app_8506c_mixes;
CREATE POLICY "allow_public_read_mixes" ON app_8506c_mixes FOR SELECT USING (true);

-- Mix_tobaccos: Public read
ALTER TABLE app_8506c_mix_tobaccos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mix_tobaccos" ON app_8506c_mix_tobaccos;
CREATE POLICY "allow_public_read_mix_tobaccos" ON app_8506c_mix_tobaccos FOR SELECT USING (true);

-- Mix_tags: Public read
ALTER TABLE app_8506c_mix_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mix_tags" ON app_8506c_mix_tags;
CREATE POLICY "allow_public_read_mix_tags" ON app_8506c_mix_tags FOR SELECT USING (true);

-- Likes: Public read
ALTER TABLE app_8506c_likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_likes" ON app_8506c_likes;
CREATE POLICY "allow_public_read_likes" ON app_8506c_likes FOR SELECT USING (true);

-- ============================================================================
-- 10. FUNCTION: Safely decrement like count
-- ============================================================================
CREATE OR REPLACE FUNCTION app_8506c_decrement_like_count(mix_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE app_8506c_mixes
  SET like_count = GREATEST(0, like_count - 1)
  WHERE id = mix_uuid;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 11. FUNCTION: Increment like count
-- ============================================================================
CREATE OR REPLACE FUNCTION app_8506c_increment_like_count(mix_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE app_8506c_mixes
  SET like_count = COALESCE(like_count, 0) + 1
  WHERE id = mix_uuid;
END;
$$ LANGUAGE plpgsql;

COMMIT;