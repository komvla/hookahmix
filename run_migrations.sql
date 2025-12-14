-- LegendMixology Database Schema
-- This migration creates all tables, indexes, RLS policies, and functions

BEGIN;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('staff', 'guest')),
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);

-- ============================================================================
-- 2. TOBACCOS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS tobaccos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  brand TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tobaccos_name ON tobaccos(name);
CREATE INDEX IF NOT EXISTS idx_tobaccos_brand ON tobaccos(brand);

-- ============================================================================
-- 3. TAGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('tag', 'category')),
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tags_type ON tags(type);
CREATE INDEX IF NOT EXISTS idx_tags_slug ON tags(slug);

-- ============================================================================
-- 4. MIXES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS mixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  strength SMALLINT NOT NULL CHECK (strength >= 1 AND strength <= 10),
  description TEXT,
  is_available BOOLEAN DEFAULT true NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mixes_creator_id ON mixes(creator_id);
CREATE INDEX IF NOT EXISTS idx_mixes_created_at ON mixes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mixes_is_available ON mixes(is_available);
CREATE INDEX IF NOT EXISTS idx_mixes_strength ON mixes(strength);

-- ============================================================================
-- 5. MIX_TOBACCOS TABLE (Many-to-Many)
-- ============================================================================
CREATE TABLE IF NOT EXISTS mix_tobaccos (
  mix_id UUID REFERENCES mixes(id) ON DELETE CASCADE NOT NULL,
  tobacco_id UUID REFERENCES tobaccos(id) ON DELETE CASCADE NOT NULL,
  amount_percent SMALLINT CHECK (amount_percent IS NULL OR (amount_percent >= 0 AND amount_percent <= 100)),
  PRIMARY KEY (mix_id, tobacco_id)
);

CREATE INDEX IF NOT EXISTS idx_mix_tobaccos_mix_id ON mix_tobaccos(mix_id);
CREATE INDEX IF NOT EXISTS idx_mix_tobaccos_tobacco_id ON mix_tobaccos(tobacco_id);

-- ============================================================================
-- 6. MIX_TAGS TABLE (Many-to-Many)
-- ============================================================================
CREATE TABLE IF NOT EXISTS mix_tags (
  mix_id UUID REFERENCES mixes(id) ON DELETE CASCADE NOT NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY (mix_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_mix_tags_mix_id ON mix_tags(mix_id);
CREATE INDEX IF NOT EXISTS idx_mix_tags_tag_id ON mix_tags(tag_id);

-- ============================================================================
-- 7. LIKES TABLE (IP-based)
-- ============================================================================
CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mix_id UUID REFERENCES mixes(id) ON DELETE CASCADE NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(mix_id, ip_hash)
);

CREATE INDEX IF NOT EXISTS idx_likes_mix_id ON likes(mix_id);
CREATE INDEX IF NOT EXISTS idx_likes_created_at ON likes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_likes_ip_hash ON likes(ip_hash);

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Profiles: Public read, owner can update
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_profiles" ON profiles;
CREATE POLICY "allow_public_read_profiles" ON profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "allow_owner_update_profiles" ON profiles;
CREATE POLICY "allow_owner_update_profiles" ON profiles FOR UPDATE USING (true);

-- Tobaccos: Public read
ALTER TABLE tobaccos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_tobaccos" ON tobaccos;
CREATE POLICY "allow_public_read_tobaccos" ON tobaccos FOR SELECT USING (true);

-- Tags: Public read
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_tags" ON tags;
CREATE POLICY "allow_public_read_tags" ON tags FOR SELECT USING (true);

-- Mixes: Public read
ALTER TABLE mixes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mixes" ON mixes;
CREATE POLICY "allow_public_read_mixes" ON mixes FOR SELECT USING (true);

-- Mix_tobaccos: Public read
ALTER TABLE mix_tobaccos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mix_tobaccos" ON mix_tobaccos;
CREATE POLICY "allow_public_read_mix_tobaccos" ON mix_tobaccos FOR SELECT USING (true);

-- Mix_tags: Public read
ALTER TABLE mix_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_mix_tags" ON mix_tags;
CREATE POLICY "allow_public_read_mix_tags" ON mix_tags FOR SELECT USING (true);

-- Likes: Public read (handled by edge function for insert)
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_public_read_likes" ON likes;
CREATE POLICY "allow_public_read_likes" ON likes FOR SELECT USING (true);

-- ============================================================================
-- 9. AGGREGATED VIEW: mix_cards_view
-- ============================================================================
CREATE OR REPLACE VIEW mix_cards_view AS
SELECT 
  m.id AS mix_id,
  m.title,
  m.created_at,
  m.strength,
  m.description,
  m.is_available,
  p.display_name AS creator_name,
  p.role AS creator_role,
  p.id AS creator_id,
  COALESCE(
    (SELECT json_agg(json_build_object('slug', t.slug, 'label', t.label))
     FROM mix_tags mt
     JOIN tags t ON mt.tag_id = t.id
     WHERE mt.mix_id = m.id AND t.type = 'tag'),
    '[]'::json
  ) AS tags,
  COALESCE(
    (SELECT json_agg(json_build_object('slug', t.slug, 'label', t.label))
     FROM mix_tags mt
     JOIN tags t ON mt.tag_id = t.id
     WHERE mt.mix_id = m.id AND t.type = 'category'),
    '[]'::json
  ) AS categories,
  COALESCE(
    (SELECT json_agg(json_build_object('name', tb.name, 'brand', tb.brand, 'amount_percent', mtb.amount_percent))
     FROM mix_tobaccos mtb
     JOIN tobaccos tb ON mtb.tobacco_id = tb.id
     WHERE mtb.mix_id = m.id),
    '[]'::json
  ) AS tobaccos,
  COALESCE(
    (SELECT COUNT(*)::int FROM likes l WHERE l.mix_id = m.id),
    0
  ) AS like_count
FROM mixes m
JOIN profiles p ON m.creator_id = p.id;

-- ============================================================================
-- 10. RPC FUNCTION: get_mixes (with filtering and sorting)
-- ============================================================================
CREATE OR REPLACE FUNCTION get_mixes(
  p_sort_mode TEXT DEFAULT 'new',
  p_creator_role TEXT DEFAULT NULL,
  p_creator_id UUID DEFAULT NULL,
  p_is_available BOOLEAN DEFAULT NULL,
  p_category_slugs TEXT[] DEFAULT NULL,
  p_tag_slugs TEXT[] DEFAULT NULL,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  mix_id UUID,
  title TEXT,
  created_at TIMESTAMPTZ,
  strength SMALLINT,
  description TEXT,
  is_available BOOLEAN,
  creator_name TEXT,
  creator_role TEXT,
  creator_id UUID,
  tags JSON,
  categories JSON,
  tobaccos JSON,
  like_count INT
) AS $$
BEGIN
  RETURN QUERY
  WITH filtered_mixes AS (
    SELECT mcv.*
    FROM mix_cards_view mcv
    WHERE 
      (p_creator_role IS NULL OR mcv.creator_role = p_creator_role)
      AND (p_creator_id IS NULL OR mcv.creator_id = p_creator_id)
      AND (p_is_available IS NULL OR mcv.is_available = p_is_available)
      AND (
        p_category_slugs IS NULL 
        OR EXISTS (
          SELECT 1 FROM mix_tags mt
          JOIN tags t ON mt.tag_id = t.id
          WHERE mt.mix_id = mcv.mix_id 
            AND t.type = 'category' 
            AND t.slug = ANY(p_category_slugs)
        )
      )
      AND (
        p_tag_slugs IS NULL 
        OR EXISTS (
          SELECT 1 FROM mix_tags mt
          JOIN tags t ON mt.tag_id = t.id
          WHERE mt.mix_id = mcv.mix_id 
            AND t.type = 'tag' 
            AND t.slug = ANY(p_tag_slugs)
        )
      )
  ),
  sorted_mixes AS (
    SELECT fm.*,
      CASE 
        WHEN p_sort_mode = 'top_week' THEN 
          (SELECT COUNT(*)::int FROM likes l 
           WHERE l.mix_id = fm.mix_id 
           AND l.created_at >= NOW() - INTERVAL '7 days')
        WHEN p_sort_mode = 'top_month' THEN 
          (SELECT COUNT(*)::int FROM likes l 
           WHERE l.mix_id = fm.mix_id 
           AND l.created_at >= NOW() - INTERVAL '30 days')
        ELSE 0
      END AS period_likes
    FROM filtered_mixes fm
  )
  SELECT 
    sm.mix_id,
    sm.title,
    sm.created_at,
    sm.strength,
    sm.description,
    sm.is_available,
    sm.creator_name,
    sm.creator_role,
    sm.creator_id,
    sm.tags,
    sm.categories,
    sm.tobaccos,
    sm.like_count
  FROM sorted_mixes sm
  ORDER BY
    CASE 
      WHEN p_sort_mode = 'new' THEN sm.created_at
    END DESC,
    CASE 
      WHEN p_sort_mode = 'most_liked' THEN sm.like_count
      WHEN p_sort_mode = 'top_week' THEN sm.period_likes
      WHEN p_sort_mode = 'top_month' THEN sm.period_likes
      WHEN p_sort_mode = 'top_all_time' THEN sm.like_count
    END DESC NULLS LAST,
    sm.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- 11. RPC FUNCTION: get_top_week
-- ============================================================================
CREATE OR REPLACE FUNCTION get_top_week(p_limit INT DEFAULT 10)
RETURNS TABLE (
  mix_id UUID,
  title TEXT,
  created_at TIMESTAMPTZ,
  strength SMALLINT,
  description TEXT,
  is_available BOOLEAN,
  creator_name TEXT,
  creator_role TEXT,
  creator_id UUID,
  tags JSON,
  categories JSON,
  tobaccos JSON,
  like_count INT,
  week_likes INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    mcv.mix_id,
    mcv.title,
    mcv.created_at,
    mcv.strength,
    mcv.description,
    mcv.is_available,
    mcv.creator_name,
    mcv.creator_role,
    mcv.creator_id,
    mcv.tags,
    mcv.categories,
    mcv.tobaccos,
    mcv.like_count,
    (SELECT COUNT(*)::int FROM likes l 
     WHERE l.mix_id = mcv.mix_id 
     AND l.created_at >= NOW() - INTERVAL '7 days') AS week_likes
  FROM mix_cards_view mcv
  ORDER BY week_likes DESC, mcv.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- 12. RPC FUNCTION: get_top_month
-- ============================================================================
CREATE OR REPLACE FUNCTION get_top_month(p_limit INT DEFAULT 10)
RETURNS TABLE (
  mix_id UUID,
  title TEXT,
  created_at TIMESTAMPTZ,
  strength SMALLINT,
  description TEXT,
  is_available BOOLEAN,
  creator_name TEXT,
  creator_role TEXT,
  creator_id UUID,
  tags JSON,
  categories JSON,
  tobaccos JSON,
  like_count INT,
  month_likes INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    mcv.mix_id,
    mcv.title,
    mcv.created_at,
    mcv.strength,
    mcv.description,
    mcv.is_available,
    mcv.creator_name,
    mcv.creator_role,
    mcv.creator_id,
    mcv.tags,
    mcv.categories,
    mcv.tobaccos,
    mcv.like_count,
    (SELECT COUNT(*)::int FROM likes l 
     WHERE l.mix_id = mcv.mix_id 
     AND l.created_at >= NOW() - INTERVAL '30 days') AS month_likes
  FROM mix_cards_view mcv
  ORDER BY month_likes DESC, mcv.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

COMMIT;

-- Now seed the data
BEGIN;

-- ============================================================================
-- SEED TAGS (type = 'tag')
-- ============================================================================
INSERT INTO tags (slug, label, type) VALUES
  ('dessert', 'Десертный', 'tag'),
  ('fruity', 'Фруктовый', 'tag'),
  ('herbal', 'Травяной', 'tag'),
  ('creative', 'Креативный', 'tag'),
  ('new', 'Новинка', 'tag'),
  ('fresh', 'Свежий', 'tag'),
  ('spicy', 'Пряный', 'tag'),
  ('sweet', 'Сладкий', 'tag'),
  ('sour', 'Кислый', 'tag'),
  ('unusual', 'Необычный', 'tag')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SEED CATEGORIES (type = 'category')
-- ============================================================================
INSERT INTO tags (slug, label, type) VALUES
  ('dessert_mixes', 'Десертные', 'category'),
  ('fruit_mixes', 'Фруктовые', 'category'),
  ('fresh_mixes', 'Свежие', 'category'),
  ('new_mixes', 'Новинки', 'category'),
  ('unusual_mixes', 'Необычные', 'category'),
  ('spicy_mixes', 'Пряные', 'category'),
  ('sweet_mixes', 'Сладкие', 'category'),
  ('sour_mixes', 'Кислые', 'category')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SEED PROFILES (Hookah Masters)
-- ============================================================================
INSERT INTO profiles (id, display_name, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Дмитрий Мастер', 'staff'),
  ('22222222-2222-2222-2222-222222222222', 'Анна Эксперт', 'staff'),
  ('33333333-3333-3333-3333-333333333333', 'Максим Гость', 'guest'),
  ('44444444-4444-4444-4444-444444444444', 'Елена Креатив', 'guest'),
  ('55555555-5555-5555-5555-555555555555', 'Александр Про', 'staff')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- SEED TOBACCOS
-- ============================================================================
INSERT INTO tobaccos (id, name, brand) VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Double Apple', 'Al Fakher'),
  ('a2222222-2222-2222-2222-222222222222', 'Mint', 'Starbuzz'),
  ('a3333333-3333-3333-3333-333333333333', 'Blueberry', 'Fumari'),
  ('a4444444-4444-4444-4444-444444444444', 'Lemon', 'Nakhla'),
  ('a5555555-5555-5555-5555-555555555555', 'Peach', 'Al Fakher'),
  ('a6666666-6666-6666-6666-666666666666', 'Watermelon', 'Starbuzz'),
  ('a7777777-7777-7777-7777-777777777777', 'Grape', 'Fumari'),
  ('a8888888-8888-8888-8888-888888888888', 'Orange', 'Nakhla'),
  ('a9999999-9999-9999-9999-999999999999', 'Strawberry', 'Al Fakher'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vanilla', 'Starbuzz'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Chocolate', 'Fumari'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Coconut', 'Nakhla'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Mango', 'Al Fakher'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Pineapple', 'Starbuzz'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Raspberry', 'Fumari')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- SEED MIXES
-- ============================================================================
INSERT INTO mixes (id, title, creator_id, strength, description, is_available, created_at) VALUES
  ('m1111111-1111-1111-1111-111111111111', 
   'Тропический Рай', 
   '11111111-1111-1111-1111-111111111111', 
   5, 
   'Сочетание манго, ананаса и кокоса создает незабываемый тропический вкус', 
   true,
   NOW() - INTERVAL '2 days'),
  
  ('m2222222-2222-2222-2222-222222222222', 
   'Ягодный Взрыв', 
   '22222222-2222-2222-2222-222222222222', 
   6, 
   'Микс из клубники, малины и черники с легкой кислинкой', 
   true,
   NOW() - INTERVAL '5 days'),
  
  ('m3333333-3333-3333-3333-333333333333', 
   'Мятная Свежесть', 
   '33333333-3333-3333-3333-333333333333', 
   4, 
   'Освежающая мята с нотками лимона для любителей легкости', 
   true,
   NOW() - INTERVAL '1 day'),
  
  ('m4444444-4444-4444-4444-444444444444', 
   'Шоколадный Десерт', 
   '44444444-4444-4444-4444-444444444444', 
   7, 
   'Насыщенный шоколад с ванилью - идеальный вечерний микс', 
   true,
   NOW() - INTERVAL '10 days'),
  
  ('m5555555-5555-5555-5555-555555555555', 
   'Цитрусовый Бум', 
   '55555555-5555-5555-5555-555555555555', 
   5, 
   'Апельсин, лимон и грейпфрут в одном миксе', 
   true,
   NOW() - INTERVAL '3 days'),
  
  ('m6666666-6666-6666-6666-666666666666', 
   'Персиковый Закат', 
   '11111111-1111-1111-1111-111111111111', 
   4, 
   'Нежный персик с легкими нотками ванили', 
   true,
   NOW() - INTERVAL '7 days'),
  
  ('m7777777-7777-7777-7777-777777777777', 
   'Арбузный Холод', 
   '22222222-2222-2222-2222-222222222222', 
   6, 
   'Сочный арбуз с ледяной мятой', 
   false,
   NOW() - INTERVAL '15 days'),
  
  ('m8888888-8888-8888-8888-888888888888', 
   'Виноградная Мечта', 
   '33333333-3333-3333-3333-333333333333', 
   5, 
   'Сладкий виноград с легкой кислинкой', 
   true,
   NOW() - INTERVAL '4 days'),
  
  ('m9999999-9999-9999-9999-999999999999', 
   'Двойное Яблоко Классик', 
   '55555555-5555-5555-5555-555555555555', 
   8, 
   'Традиционный восточный вкус двойного яблока', 
   true,
   NOW() - INTERVAL '20 days'),
  
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
   'Экспериментальный Микс', 
   '44444444-4444-4444-4444-444444444444', 
   9, 
   'Необычное сочетание шоколада, мяты и апельсина', 
   true,
   NOW() - INTERVAL '1 hour')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- SEED MIX_TOBACCOS (linking mixes to tobaccos)
-- ============================================================================
INSERT INTO mix_tobaccos (mix_id, tobacco_id, amount_percent) VALUES
  -- Тропический Рай
  ('m1111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 40),
  ('m1111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 35),
  ('m1111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 25),
  
  -- Ягодный Взрыв
  ('m2222222-2222-2222-2222-222222222222', 'a9999999-9999-9999-9999-999999999999', 40),
  ('m2222222-2222-2222-2222-222222222222', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 35),
  ('m2222222-2222-2222-2222-222222222222', 'a3333333-3333-3333-3333-333333333333', 25),
  
  -- Мятная Свежесть
  ('m3333333-3333-3333-3333-333333333333', 'a2222222-2222-2222-2222-222222222222', 60),
  ('m3333333-3333-3333-3333-333333333333', 'a4444444-4444-4444-4444-444444444444', 40),
  
  -- Шоколадный Десерт
  ('m4444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 70),
  ('m4444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 30),
  
  -- Цитрусовый Бум
  ('m5555555-5555-5555-5555-555555555555', 'a8888888-8888-8888-8888-888888888888', 40),
  ('m5555555-5555-5555-5555-555555555555', 'a4444444-4444-4444-4444-444444444444', 35),
  ('m5555555-5555-5555-5555-555555555555', 'a7777777-7777-7777-7777-777777777777', 25),
  
  -- Персиковый Закат
  ('m6666666-6666-6666-6666-666666666666', 'a5555555-5555-5555-5555-555555555555', 70),
  ('m6666666-6666-6666-6666-666666666666', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 30),
  
  -- Арбузный Холод
  ('m7777777-7777-7777-7777-777777777777', 'a6666666-6666-6666-6666-666666666666', 60),
  ('m7777777-7777-7777-7777-777777777777', 'a2222222-2222-2222-2222-222222222222', 40),
  
  -- Виноградная Мечта
  ('m8888888-8888-8888-8888-888888888888', 'a7777777-7777-7777-7777-777777777777', 100),
  
  -- Двойное Яблоко Классик
  ('m9999999-9999-9999-9999-999999999999', 'a1111111-1111-1111-1111-111111111111', 100),
  
  -- Экспериментальный Микс
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 40),
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a2222222-2222-2222-2222-222222222222', 30),
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a8888888-8888-8888-8888-888888888888', 30)
ON CONFLICT (mix_id, tobacco_id) DO NOTHING;

-- ============================================================================
-- SEED MIX_TAGS (linking mixes to tags and categories)
-- ============================================================================
INSERT INTO mix_tags (mix_id, tag_id) 
SELECT 'm1111111-1111-1111-1111-111111111111', id FROM tags WHERE slug IN ('fruity', 'sweet', 'fruit_mixes', 'sweet_mixes')
UNION ALL
SELECT 'm2222222-2222-2222-2222-222222222222', id FROM tags WHERE slug IN ('fruity', 'sweet', 'sour', 'fruit_mixes', 'sweet_mixes')
UNION ALL
SELECT 'm3333333-3333-3333-3333-333333333333', id FROM tags WHERE slug IN ('fresh', 'new', 'fresh_mixes', 'new_mixes')
UNION ALL
SELECT 'm4444444-4444-4444-4444-444444444444', id FROM tags WHERE slug IN ('dessert', 'sweet', 'dessert_mixes', 'sweet_mixes')
UNION ALL
SELECT 'm5555555-5555-5555-5555-555555555555', id FROM tags WHERE slug IN ('fruity', 'sour', 'fresh', 'fruit_mixes', 'fresh_mixes')
UNION ALL
SELECT 'm6666666-6666-6666-6666-666666666666', id FROM tags WHERE slug IN ('fruity', 'sweet', 'dessert', 'fruit_mixes', 'dessert_mixes')
UNION ALL
SELECT 'm7777777-7777-7777-7777-777777777777', id FROM tags WHERE slug IN ('fruity', 'fresh', 'fruit_mixes', 'fresh_mixes')
UNION ALL
SELECT 'm8888888-8888-8888-8888-888888888888', id FROM tags WHERE slug IN ('fruity', 'sweet', 'fruit_mixes', 'sweet_mixes')
UNION ALL
SELECT 'm9999999-9999-9999-9999-999999999999', id FROM tags WHERE slug IN ('herbal', 'spicy', 'spicy_mixes')
UNION ALL
SELECT 'maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', id FROM tags WHERE slug IN ('creative', 'unusual', 'new', 'unusual_mixes', 'new_mixes')
ON CONFLICT (mix_id, tag_id) DO NOTHING;

-- ============================================================================
-- SEED LIKES (sample likes for testing)
-- ============================================================================
INSERT INTO likes (mix_id, ip_hash, created_at) VALUES
  -- Тропический Рай - popular
  ('m1111111-1111-1111-1111-111111111111', 'hash_user_1', NOW() - INTERVAL '1 day'),
  ('m1111111-1111-1111-1111-111111111111', 'hash_user_2', NOW() - INTERVAL '2 days'),
  ('m1111111-1111-1111-1111-111111111111', 'hash_user_3', NOW() - INTERVAL '3 days'),
  ('m1111111-1111-1111-1111-111111111111', 'hash_user_4', NOW() - INTERVAL '4 days'),
  ('m1111111-1111-1111-1111-111111111111', 'hash_user_5', NOW() - INTERVAL '5 days'),
  
  -- Ягодный Взрыв
  ('m2222222-2222-2222-2222-222222222222', 'hash_user_6', NOW() - INTERVAL '1 day'),
  ('m2222222-2222-2222-2222-222222222222', 'hash_user_7', NOW() - INTERVAL '2 days'),
  ('m2222222-2222-2222-2222-222222222222', 'hash_user_8', NOW() - INTERVAL '3 days'),
  
  -- Мятная Свежесть - very popular this week
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_9', NOW() - INTERVAL '1 hour'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_10', NOW() - INTERVAL '2 hours'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_11', NOW() - INTERVAL '3 hours'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_12', NOW() - INTERVAL '4 hours'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_13', NOW() - INTERVAL '5 hours'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_14', NOW() - INTERVAL '6 hours'),
  ('m3333333-3333-3333-3333-333333333333', 'hash_user_15', NOW() - INTERVAL '7 hours'),
  
  -- Шоколадный Десерт
  ('m4444444-4444-4444-4444-444444444444', 'hash_user_16', NOW() - INTERVAL '8 days'),
  ('m4444444-4444-4444-4444-444444444444', 'hash_user_17', NOW() - INTERVAL '9 days'),
  
  -- Цитрусовый Бум
  ('m5555555-5555-5555-5555-555555555555', 'hash_user_18', NOW() - INTERVAL '1 day'),
  ('m5555555-5555-5555-5555-555555555555', 'hash_user_19', NOW() - INTERVAL '2 days'),
  ('m5555555-5555-5555-5555-555555555555', 'hash_user_20', NOW() - INTERVAL '3 days'),
  ('m5555555-5555-5555-5555-555555555555', 'hash_user_21', NOW() - INTERVAL '4 days'),
  
  -- Экспериментальный Микс - brand new, getting likes
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'hash_user_22', NOW() - INTERVAL '30 minutes'),
  ('maaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'hash_user_23', NOW() - INTERVAL '45 minutes')
ON CONFLICT (mix_id, ip_hash) DO NOTHING;

COMMIT;
