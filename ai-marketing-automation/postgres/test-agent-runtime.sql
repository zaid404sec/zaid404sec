\set ON_ERROR_STOP on

DO $assert_role$
BEGIN
  IF (SELECT rolsuper OR rolcreatedb OR rolcreaterole
      FROM pg_roles WHERE rolname='pac_agent_worker') THEN
    RAISE EXCEPTION 'Worker role must not be superuser or able to create databases/roles.';
  END IF;
  IF has_database_privilege('pac_agent_worker','n8n','CONNECT') THEN
    RAISE EXCEPTION 'Worker role must not connect to the n8n database.';
  END IF;
  IF NOT has_database_privilege('pac_agent_worker','pac_agent_runtime','CONNECT') THEN
    RAISE EXCEPTION 'Worker role cannot connect to its agent runtime database.';
  END IF;
END;
$assert_role$;

SET ROLE pac_agent_worker;
INSERT INTO pac_agent_runtime.agent_jobs(lead_id,job_type,idempotency_key)
VALUES ('11111111-1111-4111-8111-111111111111','lead_explain','offline-demo-job-key-0001');
INSERT INTO pac_agent_runtime.agent_job_attempts(job_id,attempt_number,worker_id,result_status)
SELECT id,1,'ci-worker','retry_wait'
FROM pac_agent_runtime.agent_jobs
WHERE idempotency_key='offline-demo-job-key-0001';
INSERT INTO pac_agent_runtime.agent_run_events(job_id,event_type,redacted_metadata)
SELECT id,'DRAFT_CREATED','{"mode":"offline-demo","synthetic":true}'::jsonb
FROM pac_agent_runtime.agent_jobs
WHERE idempotency_key='offline-demo-job-key-0001';
INSERT INTO pac_agent_runtime.agent_draft_cache(lead_id,draft_version,model_name,prompt_version,prompt_sha256,draft_sha256)
VALUES ('11111111-1111-4111-8111-111111111111',1,'ci-stub-model','ci-prompt-v1',repeat('a',64),repeat('b',64));
RESET ROLE;

DO $assert_state$
DECLARE v_jobs integer; v_attempts integer; v_events integer; v_drafts integer;
BEGIN
  SELECT count(*) INTO v_jobs FROM pac_agent_runtime.agent_jobs
    WHERE idempotency_key='offline-demo-job-key-0001';
  SELECT count(*) INTO v_attempts FROM pac_agent_runtime.agent_job_attempts;
  SELECT count(*) INTO v_events FROM pac_agent_runtime.agent_run_events;
  SELECT count(*) INTO v_drafts FROM pac_agent_runtime.agent_draft_cache;
  IF v_jobs<>1 OR v_attempts<>1 OR v_events<>1 OR v_drafts<>1 THEN
    RAISE EXCEPTION 'Local agent runtime synthetic write/read test failed.';
  END IF;
  IF has_database_privilege('pac_agent_worker','n8n','CONNECT') THEN
    RAISE EXCEPTION 'Worker role unexpectedly obtained access to n8n.';
  END IF;
END;
$assert_state$;

SELECT 'PASS: separate n8n and pac_agent_runtime databases; least-privilege worker; idempotent agent runtime schema; synthetic job/attempt/event/draft cache.' AS result;
