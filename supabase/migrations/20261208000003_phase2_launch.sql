-- Phase 2 Launch Migration: budgets, recurring expenses, merchant rules, read-only balance share links, multi-currency ledger fields

ALTER TABLE juvaru.ledger_entries
  ADD COLUMN IF NOT EXISTS base_currency CHAR(3),
  ADD COLUMN IF NOT EXISTS recurring_rule_id UUID;

CREATE TABLE IF NOT EXISTS juvaru.budgets (
  id UUID PRIMARY KEY,
  space_id UUID NOT NULL REFERENCES juvaru.personal_spaces(id) ON DELETE CASCADE,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'ALL',
  limit_minor BIGINT NOT NULL CHECK (limit_minor > 0),
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  month_key CHAR(7) CHECK (month_key IS NULL OR month_key ~ '^\d{4}-\d{2}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS juvaru.recurring_expenses (
  id UUID PRIMARY KEY,
  group_id UUID REFERENCES juvaru.groups(id) ON DELETE CASCADE,
  friend_link_id UUID REFERENCES juvaru.friends(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  split_type TEXT NOT NULL DEFAULT 'equal',
  payer_id UUID NOT NULL,
  participant_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'yearly')),
  next_due_ms BIGINT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  last_generated_ms BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS juvaru.merchant_rules (
  id UUID PRIMARY KEY,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  normalized_merchant TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  default_decision TEXT NOT NULL CHECK (default_decision IN ('PERSONAL', 'SHARED')),
  target_group_id UUID REFERENCES juvaru.groups(id) ON DELETE SET NULL,
  hit_count INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_user_id, normalized_merchant)
);

CREATE TABLE IF NOT EXISTS juvaru.balance_share_links (
  id UUID PRIMARY KEY,
  share_token TEXT NOT NULL UNIQUE,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id UUID REFERENCES juvaru.groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  summary_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  revoked_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION juvaru.get_readonly_balance_link(p_token TEXT)
RETURNS TABLE (
  title TEXT,
  currency CHAR(3),
  summary_json JSONB,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = juvaru, public
AS $$
  SELECT b.title, b.currency, b.summary_json, b.created_at
  FROM juvaru.balance_share_links b
  WHERE b.share_token = p_token
    AND b.revoked_at IS NULL
    AND (b.expires_at IS NULL OR b.expires_at > NOW())
  LIMIT 1;
$$;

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

ALTER TABLE juvaru.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE juvaru.budgets FORCE ROW LEVEL SECURITY;

ALTER TABLE juvaru.recurring_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE juvaru.recurring_expenses FORCE ROW LEVEL SECURITY;

ALTER TABLE juvaru.merchant_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE juvaru.merchant_rules FORCE ROW LEVEL SECURITY;

ALTER TABLE juvaru.balance_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE juvaru.balance_share_links FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS budgets_owner ON juvaru.budgets;
CREATE POLICY budgets_owner ON juvaru.budgets
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

DROP POLICY IF EXISTS recurring_select ON juvaru.recurring_expenses;
CREATE POLICY recurring_select ON juvaru.recurring_expenses
  FOR SELECT USING (
    created_by = auth.uid()
    OR (group_id IS NOT NULL AND juvaru.is_group_member(group_id, auth.uid()))
  );

DROP POLICY IF EXISTS recurring_insert ON juvaru.recurring_expenses;
CREATE POLICY recurring_insert ON juvaru.recurring_expenses
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND (group_id IS NULL OR juvaru.is_group_member(group_id, auth.uid()))
  );

DROP POLICY IF EXISTS recurring_update ON juvaru.recurring_expenses;
CREATE POLICY recurring_update ON juvaru.recurring_expenses
  FOR UPDATE USING (
    created_by = auth.uid()
    OR (group_id IS NOT NULL AND juvaru.is_group_member(group_id, auth.uid()))
  );

DROP POLICY IF EXISTS merchant_rules_owner ON juvaru.merchant_rules;
CREATE POLICY merchant_rules_owner ON juvaru.merchant_rules
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

DROP POLICY IF EXISTS balance_links_owner ON juvaru.balance_share_links;
CREATE POLICY balance_links_owner ON juvaru.balance_share_links
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());
