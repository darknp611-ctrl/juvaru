-- Phase 0 baseline schema check
-- Phase 1 will add full auth-linked append-only ledger, RLS policies, and outbox sync tables.

CREATE SCHEMA IF NOT EXISTS juvaru;

CREATE TABLE IF NOT EXISTS juvaru.schema_health (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  phase TEXT NOT NULL DEFAULT 'phase-0',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO juvaru.schema_health (id, phase)
VALUES (1, 'phase-0')
ON CONFLICT (id) DO NOTHING;
