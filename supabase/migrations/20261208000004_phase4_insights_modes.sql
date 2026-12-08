-- Phase 4 Migration: Household & Trip group modes, digest preferences

ALTER TABLE juvaru.groups
  ADD COLUMN IF NOT EXISTS group_mode TEXT NOT NULL DEFAULT 'standard'
    CHECK (group_mode IN ('standard', 'household', 'trip')),
  ADD COLUMN IF NOT EXISTS trip_currency CHAR(3);

CREATE TABLE IF NOT EXISTS juvaru.user_preferences (
  owner_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  digest_mode BOOLEAN NOT NULL DEFAULT FALSE,
  digest_hour SMALLINT NOT NULL DEFAULT 20 CHECK (digest_hour >= 0 AND digest_hour <= 23),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE juvaru.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE juvaru.user_preferences FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_preferences_owner ON juvaru.user_preferences;
CREATE POLICY user_preferences_owner ON juvaru.user_preferences
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

CREATE OR REPLACE FUNCTION juvaru.delete_and_anonymize_account(target_uid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = juvaru, public
AS $$
BEGIN
  IF auth.uid() IS DISTINCT FROM target_uid THEN
    RAISE EXCEPTION 'Only the account owner can delete their account';
  END IF;
  DELETE FROM juvaru.user_preferences WHERE owner_user_id = target_uid;
  DELETE FROM juvaru.budgets WHERE owner_user_id = target_uid;
  DELETE FROM juvaru.merchant_rules WHERE owner_user_id = target_uid;
  DELETE FROM juvaru.balance_share_links WHERE owner_user_id = target_uid;
  UPDATE juvaru.recurring_expenses SET active = FALSE WHERE created_by = target_uid;
  DELETE FROM juvaru.personal_entries WHERE owner_user_id = target_uid;
  DELETE FROM juvaru.personal_spaces WHERE owner_user_id = target_uid;
  DELETE FROM juvaru.consent_records WHERE user_id = target_uid;
  UPDATE juvaru.profiles
  SET display_name = 'Deleted user',
      deleted_at = NOW()
  WHERE id = target_uid;
END;
$$;
