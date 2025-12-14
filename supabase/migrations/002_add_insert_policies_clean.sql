-- Add INSERT policies for Master Dashboard functionality with app_8506c_ prefix
-- Safe to run multiple times (drops existing policies first)

BEGIN;

-- ============================================================================
-- PROFILES: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_profiles" ON app_8506c_profiles;
CREATE POLICY "allow_public_insert_profiles" 
ON app_8506c_profiles 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- CATEGORIES: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_categories" ON app_8506c_categories;
CREATE POLICY "allow_public_insert_categories" 
ON app_8506c_categories 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- TAGS: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_tags" ON app_8506c_tags;
CREATE POLICY "allow_public_insert_tags" 
ON app_8506c_tags 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- TOBACCOS: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_tobaccos" ON app_8506c_tobaccos;
CREATE POLICY "allow_public_insert_tobaccos" 
ON app_8506c_tobaccos 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- MIXES: Allow public insert and update
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_mixes" ON app_8506c_mixes;
CREATE POLICY "allow_public_insert_mixes" 
ON app_8506c_mixes 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "allow_public_update_mixes" ON app_8506c_mixes;
CREATE POLICY "allow_public_update_mixes" 
ON app_8506c_mixes 
FOR UPDATE 
USING (true);

-- ============================================================================
-- MIX_TOBACCOS: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_mix_tobaccos" ON app_8506c_mix_tobaccos;
CREATE POLICY "allow_public_insert_mix_tobaccos" 
ON app_8506c_mix_tobaccos 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- MIX_TAGS: Allow public insert
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_mix_tags" ON app_8506c_mix_tags;
CREATE POLICY "allow_public_insert_mix_tags" 
ON app_8506c_mix_tags 
FOR INSERT 
WITH CHECK (true);

-- ============================================================================
-- LIKES: Allow public insert and delete
-- ============================================================================
DROP POLICY IF EXISTS "allow_public_insert_likes" ON app_8506c_likes;
CREATE POLICY "allow_public_insert_likes" 
ON app_8506c_likes 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "allow_public_delete_likes" ON app_8506c_likes;
CREATE POLICY "allow_public_delete_likes" 
ON app_8506c_likes 
FOR DELETE 
USING (true);

COMMIT;