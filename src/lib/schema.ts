/** HISAARA persistent schema, as a string so it ships with every build
 * output (standalone/serverless/Docker) without relying on a loose .sql
 * file being present on disk at runtime. Money always stored as integer
 * paise. Corrections and conflicting claims are append-only: originals
 * are never overwritten, only superseded, so disputes can be reconciled
 * with evidence. */
export const SCHEMA_SQL = `
-- HISAARA persistent schema. Money always stored as integer paise.
-- Corrections and conflicting claims are append-only: originals are never
-- overwritten, only superseded, so disputes can be reconciled with evidence.

CREATE TABLE IF NOT EXISTS workers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  language TEXT NOT NULL DEFAULT 'hi-en',
  upi_vpa TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS contractors (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  name TEXT NOT NULL,
  phone TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_contractors_worker ON contractors(worker_id);

CREATE TABLE IF NOT EXISTS agreements (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  contractor_id TEXT NOT NULL REFERENCES contractors(id),
  item TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_rate_paise INTEGER NOT NULL CHECK (unit_rate_paise > 0),
  total_value_paise INTEGER NOT NULL CHECK (total_value_paise >= 0),
  delivered_quantity INTEGER NOT NULL DEFAULT 0 CHECK (delivered_quantity >= 0),
  status TEXT NOT NULL DEFAULT 'pending_acknowledgment',
  share_token TEXT NOT NULL UNIQUE,
  due_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  acknowledged_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_agreements_worker ON agreements(worker_id);
CREATE INDEX IF NOT EXISTS idx_agreements_contractor ON agreements(contractor_id);

-- Work Fingerprint: append-only chronological timeline per agreement.
CREATE TABLE IF NOT EXISTS agreement_events (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  type TEXT NOT NULL,
  actor TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_events_agreement ON agreement_events(agreement_id);

CREATE TABLE IF NOT EXISTS deliveries (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_deliveries_agreement ON deliveries(agreement_id);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  method TEXT NOT NULL DEFAULT 'cash',
  kind TEXT NOT NULL DEFAULT 'partial',
  status TEXT NOT NULL DEFAULT 'worker_recorded',
  recorded_by TEXT NOT NULL,
  receipt_token TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  acknowledged_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_payments_agreement ON payments(agreement_id);

-- Hisaab Milao: conflicting claims about how much has actually been paid.
CREATE TABLE IF NOT EXISTS payment_claims (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  claimed_by TEXT NOT NULL,
  claimed_amount_paise INTEGER NOT NULL CHECK (claimed_amount_paise >= 0),
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  discrepancy_paise INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_payment_claims_agreement ON payment_claims(agreement_id);

-- Promise Drift Detector: conflicting claims about the agreed rate/terms.
CREATE TABLE IF NOT EXISTS rate_claims (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  claimed_by TEXT NOT NULL,
  claimed_rate_paise INTEGER NOT NULL CHECK (claimed_rate_paise > 0),
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  discrepancy_paise INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_rate_claims_agreement ON rate_claims(agreement_id);

-- Corrections never overwrite the original; they are proposed and applied explicitly.
CREATE TABLE IF NOT EXISTS corrections (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES agreements(id),
  suggested_by TEXT NOT NULL,
  field TEXT NOT NULL,
  old_value TEXT NOT NULL,
  new_value TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_corrections_agreement ON corrections(agreement_id);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  worker_id TEXT REFERENCES workers(id),
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  agreement_id TEXT REFERENCES agreements(id),
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_worker ON notifications(worker_id);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  category TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  description TEXT,
  occurred_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_expenses_worker ON expenses(worker_id);

CREATE TABLE IF NOT EXISTS work_sessions (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  hours REAL NOT NULL CHECK (hours > 0),
  occurred_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_work_sessions_worker ON work_sessions(worker_id);

CREATE TABLE IF NOT EXISTS savings_goals (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  name TEXT NOT NULL,
  target_paise INTEGER NOT NULL CHECK (target_paise > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS savings_contributions (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES savings_goals(id),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_contributions_goal ON savings_contributions(goal_id);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  category TEXT NOT NULL,
  monthly_limit_paise INTEGER NOT NULL CHECK (monthly_limit_paise > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL REFERENCES workers(id),
  agreement_id TEXT REFERENCES agreements(id),
  message TEXT NOT NULL,
  due_at TEXT NOT NULL,
  done_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reminders_worker ON reminders(worker_id);

-- Guards every financial mutation against duplicate submission (double-tap, retry).
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`;
