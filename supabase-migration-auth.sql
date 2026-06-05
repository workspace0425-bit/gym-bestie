-- Run this in Supabase SQL Editor to add Google Auth support
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_id uuid UNIQUE;
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);
