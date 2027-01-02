\set ON_ERROR_STOP on

-- Runs on every Compose start/upgrade; DDL is idempotent and preserves n8n.
-- Worker role is restricted to local AI execution state only.

SELECT format(
  'CREATE ROLE pac_agent_worker LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD %L',
  :'worker_password'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='pac_agent_worker')
\gexec

ALTER ROLE pac_agent_worker
  WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD :'worker_password';

REVOKE CONNECT ON DATABASE n8n FROM PUBLIC;
SELECT format('GRANT CONNECT ON DATABASE n8n TO %I', current_user)
\gexec
REVOKE CONNECT ON DATABASE n8n FROM pac_agent_worker;

SELECT format('CREATE DATABASE pac_agent_runtime OWNER %I', current_user)
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname='pac_agent_runtime')
\gexec
REVOKE ALL ON DATABASE pac_agent_runtime FROM PUBLIC;
GRANT CONNECT ON DATABASE pac_agent_runtime TO pac_agent_worker;
SELECT format('GRANT CONNECT ON DATABASE pac_agent_runtime TO %I', current_user)
\gexec

\connect pac_agent_runtime

CREATE SCHEMA IF NOT EXISTS pac_agent_runtime AUTHORIZATION CURRENT_USER;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA pac_agent_runtime FROM PUBLIC;
GRANT USAGE ON SCHEMA pac_agent_runtime TO pac_agent_worker;

CREATE TABLE IF NOT EXISTS pac_agent_runtime.schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pac_agent_runtime.agent_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid,
  job_type text NOT NULL CHECK (job_type IN ('lead_explain','followup_draft','review_draft','campaign_draft')),
  idempotency_key text NOT NULL UNIQUE CHECK (length(btrim(idempotency_key)) BETWEEN 16 AND 160),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','succeeded','retry_wait','dead')),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 20),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  lease_owner text,
  lease_expires_at timestamptz,
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CHECK ((status='running' AND lease_owner IS NOT NULL AND lease_expires_at IS NOT NULL) OR status<>'running')
);
CREATE INDEX IF NOT EXISTS agent_jobs_claim_idx
  ON pac_agent_runtime.agent_jobs(status,next_attempt_at,created_at);
CREATE INDEX IF NOT EXISTS agent_jobs_lease_idx
  ON pac_agent_runtime.agent_jobs(lease_expires_at)
  WHERE status='running';

CREATE TABLE IF NOT EXISTS pac_agent_runtime.agent_job_attempts (
  id bigserial PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES pac_agent_runtime.agent_jobs(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL CHECK (attempt_number > 0),
  worker_id text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  result_status text CHECK (result_status IN ('succeeded','retry_wait','dead','cancelled')),
  redacted_error_code text,
  UNIQUE(job_id,attempt_number)
);

CREATE TABLE IF NOT EXISTS pac_agent_runtime.agent_run_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES pac_agent_runtime.agent_jobs(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  redacted_metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(redacted_metadata)='object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_run_events_job_idx
  ON pac_agent_runtime.agent_run_events(job_id,created_at);

CREATE TABLE IF NOT EXISTS pac_agent_runtime.agent_draft_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL,
  draft_version integer NOT NULL CHECK (draft_version > 0),
  model_name text NOT NULL,
  prompt_version text NOT NULL,
  prompt_sha256 text NOT NULL CHECK (prompt_sha256 ~ '^[a-f0-9]{64}$'),
  draft_sha256 text NOT NULL CHECK (draft_sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now()+interval '7 days'),
  UNIQUE(lead_id,draft_version,model_name,prompt_version)
);
CREATE INDEX IF NOT EXISTS agent_draft_cache_expiry_idx
  ON pac_agent_runtime.agent_draft_cache(expires_at);

INSERT INTO pac_agent_runtime.schema_migrations(version)
VALUES ('20261230_001_agent_runtime')
ON CONFLICT (version) DO NOTHING;

GRANT SELECT,INSERT,UPDATE ON pac_agent_runtime.agent_jobs TO pac_agent_worker;
GRANT SELECT,INSERT ON pac_agent_runtime.agent_job_attempts TO pac_agent_worker;
GRANT SELECT,INSERT ON pac_agent_runtime.agent_run_events TO pac_agent_worker;
GRANT SELECT,INSERT,UPDATE ON pac_agent_runtime.agent_draft_cache TO pac_agent_worker;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA pac_agent_runtime TO pac_agent_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA pac_agent_runtime
  GRANT SELECT,INSERT,UPDATE ON TABLES TO pac_agent_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA pac_agent_runtime
  GRANT USAGE,SELECT ON SEQUENCES TO pac_agent_worker;
ALTER ROLE pac_agent_worker IN DATABASE pac_agent_runtime
  SET search_path = pac_agent_runtime, pg_catalog;
