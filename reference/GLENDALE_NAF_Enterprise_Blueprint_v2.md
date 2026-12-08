# GLENDALE_NAF_ALL_IN_ONE_v2.md
# Master Single-File Specification: Enterprise Reliability, Zero Data Loss, Video Continuity & GitHub v2.0.0

## 0. MASTER DIRECTIVE & SESSION LOCK (READ FIRST — MANDATORY FOR THE AI AGENT)
You are receiving the complete master specification for **GLENDALE NAF (v2.0.0)**.
1. Treat this single file as the baseline engineering and operational rulebook for this session and subsequent requests unless explicitly overridden.
2. Optimize for token and turn efficiency: do NOT waste turns with vague summaries, filler, or unrequested detours. Deliver concrete code, schemas, rules, commands, and clear capability reports.
3. For platform/database/GitHub work: enforce zero data loss, soft-delete (`deleted_at` / archive), append-only audit history (`audit_logs` / `audit_history`), optimistic concurrency (`version`), server-side authorization, and secret-safe GitHub v2.0.0 workflows.
4. For video/continuity work: never alter untouched original frames or audio outside the target window; preserve subject identity, lighting, camera motion, lens feel, color/grain, and synced audio/ambience; and state explicitly what can be executed natively vs. what requires a dedicated video model (such as Veo, Kling, Runway, or Luma) or editor/FFmpeg.
5. After reading this blueprint, ask concise, structured selection questions so the user can confirm which modules/commands to ENABLE (`true`) and which to DISABLE (`false`) for the new site before generating final production files.

---

## 1. ENTERPRISE CAPABILITY & COMMAND MENU (MODULAR SELECTION CATALOG)

### A. High Concurrency & Traffic Protection
- `EDGE_CDN_CACHE`: Edge caching, smart cache invalidation, DDoS protection, and TLS termination.
- `REVERSE_PROXY_LB`: Load balancing (`least_conn` / round-robin), upstream health checks, and automatic failover.
- `RATE_LIMITING_THROTTLING`: Per-IP and per-user rate limits, burst control, and anti-vandalism guards.
- `STATELESS_API_WORKERS`: Stateless services with token/session validation and horizontal scaling readiness.
- `MESSAGE_QUEUE_INGESTION`: Event/message queues (Kafka / RabbitMQ / BullMQ) to buffer peak bursts without dropping writes.
- `IDEMPOTENCY_KEYS`: Idempotency keys on write actions so retries or duplicate submissions never create duplicate records.
- `OPTIMISTIC_LOCKING_VERSIONING`: `version` field checks on updates so concurrent edits never overwrite each other silently.
- `PESSIMISTIC_ROW_LOCKING`: Transaction row locks (`SELECT ... FOR UPDATE`) for critical counters or state transitions.

### B. Zero Data Loss, Immutability & Auditability
- `ACID_TRANSACTIONS`: Atomic transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) to prevent partial writes.
- `WAL_DURABILITY`: Write-Ahead Logging and durable storage guarantees against crashes or power loss.
- `MULTI_REGION_REPLICATION`: Primary + replicas + failover so single-node failures do not cause data loss.
- `NO_HARD_DELETE_POLICY`: Forbid destructive `DELETE` on core domain records, evaluations, schedules, and archives.
- `SOFT_DELETE_LIFECYCLE`: Use `deleted_at` / `archived_at` / `is_archived` flags so records stay recoverable and traceable.
- `IMMUTABLE_AUDIT_LOG`: Append-only (`INSERT`-only) audit table/stream recording `actor_id`, `action`, `old_state`, `new_state`, `timestamp`, and metadata; block `UPDATE` and `DELETE` on audit history.
- `EVENT_SOURCING_SNAPSHOTS`: Immutable state-change events plus snapshots to reconstruct past states.
- `PITR_AND_IMMUTABLE_BACKUPS`: Continuous automated backups + Point-In-Time Recovery + immutable/Object-Lock backup archives.
- `CHECKSUM_INTEGRITY_VERIFICATION`: `SHA-256` checksum verification on critical exports, archives, and backups.

### C. Identity, RBAC & Server-Side Security
- `SERVER_SIDE_RBAC`: Enforce roles (`admin`, `supervisor`, `moderator`, `member`, `viewer`) on backend/database rules—never UI-only.
- `STRICT_SCHEMA_VALIDATION`: Reject invalid, missing, out-of-range, or unauthorized fields before saving.
- `SECRET_AND_ENV_ISOLATION`: Zero hardcoded secrets in code; `.env` ignored via `.gitignore`; `.env.example` provided.
- `CSRF_XSS_CORS_HARDENING`: Content Security Policy, strict CORS allowlists, output escaping/sanitization, and security headers.
- `ABUSE_AND_VANDALISM_DEFENSE`: Audit trails, burst/anomaly detection, role/account suspension hooks, and fast rollback/restore workflows.

### D. Exports, Archives & Timezones
- `DETERMINISTIC_EXPORTS`: Clean CSV, XLSX/Excel, JSON, and report exports with preserved structure and audit metadata.
- `VERSIONED_SNAPSHOT_ARCHIVES`: Immutable period/weekly archives locked after period close.
- `UTC_STORAGE_LOCAL_RENDER`: Store timestamps in UTC / ISO-8601 and render local timezones (e.g., `Africa/Algiers`, `Asia/Riyadh`, `UTC`) in UI.

### E. GitHub Engineering & Release Governance
- `REPO_HYGIENE_AND_STRUCTURE`: Clean directory layout (`src/`, `db/`, `rules/`, `scripts/`, `docs/`, `.github/workflows/`).
- `GIT_BRANCH_AND_TAG_WORKFLOW`: Protected `main` branch, feature branches, semantic tags (`v2.0.0`), and release notes/changelogs.
- `PRE_COMMIT_SECRET_SCAN`: Block commits containing API keys, tokens, or private keys.
- `CI_VALIDATION_PIPELINE`: Automated checks for syntax, schemas/rules, builds, and release artifacts.
- `ROLLBACK_RUNBOOK`: Clear step-by-step commands to revert a faulty release or restore a snapshot.

---

## 2. MACHINE-READABLE CONTRACT (JSON)

```json
{
  "project": "GLENDALE NAF",
  "version": "2.0.0",
  "target": "github_release_and_production",
  "token_and_turn_efficiency": {
    "minimize_back_and_forth_turns": true,
    "deliver_complete_code_blocks_first_pass": true,
    "avoid_redundant_summaries": true
  },
  "concurrency_and_scale": {
    "optimistic_locking_field": "version",
    "reject_stale_writes": true,
    "rate_limit_enabled": true,
    "stateless_auth_and_session": true
  },
  "data_preservation_and_audit": {
    "allow_hard_delete_on_records": false,
    "soft_delete_flag": "deleted_at",
    "append_only_audit_log": true,
    "prevent_audit_update_or_delete": true,
    "weekly_archive_snapshot_lock": true
  },
  "video_and_media_continuity": {
    "lock_untouched_original_frames": true,
    "lock_untouched_original_audio": true,
    "match_identity_lighting_camera_color_grain": true,
    "match_synced_foley_and_ambient_floor": true,
    "state_native_vs_external_model_limits": true
  },
  "github_readiness": {
    "exclude_secrets_and_env": true,
    "include_env_template": true,
    "include_v2_changelog": true,
    "clean_branch_and_tag_workflow": true
  },
  "mandatory_closing_report": {
    "include_in_every_response": true,
    "required_fields": [
      "can_execute_end_to_end_natively",
      "capabilities_or_tools_used",
      "exact_limitations_and_next_steps_for_user"
    ]
  }
}
```

---

## 3. SQL SCHEMA & TRIGGERS (POSTGRESQL — SOFT DELETE, LOCKING & IMMUTABLE AUDIT)

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS glendale_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_type VARCHAR(64) NOT NULL,
    record_key VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_by VARCHAR(128) NOT NULL,
    updated_by VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL,
    deleted_by VARCHAR(128) NULL,
    UNIQUE (record_type, record_key)
);

CREATE TABLE IF NOT EXISTS glendale_audit_log (
    audit_id BIGSERIAL PRIMARY KEY,
    target_table VARCHAR(64) NOT NULL,
    target_id TEXT NOT NULL,
    operation VARCHAR(20) NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'SOFT_DELETE', 'RESTORE')),
    actor_id VARCHAR(128) NOT NULL,
    previous_version INTEGER NULL,
    new_version INTEGER NULL,
    previous_payload JSONB NULL,
    new_payload JSONB NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION fn_block_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'glendale_audit_log is append-only and immutable: % is forbidden', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_glendale_audit_immutable ON glendale_audit_log;
CREATE TRIGGER trg_glendale_audit_immutable
BEFORE UPDATE OR DELETE ON glendale_audit_log
FOR EACH ROW EXECUTE FUNCTION fn_block_audit_mutation();

CREATE OR REPLACE FUNCTION fn_audit_glendale_records()
RETURNS TRIGGER AS $$
DECLARE
    v_op VARCHAR(20);
    v_actor VARCHAR(128);
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO glendale_audit_log (
            target_table, target_id, operation, actor_id,
            previous_version, new_version, previous_payload, new_payload
        ) VALUES (
            TG_TABLE_NAME, NEW.id::TEXT, 'INSERT', NEW.created_by,
            NULL, NEW.version, NULL, NEW.payload
        );
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        v_actor := COALESCE(NEW.deleted_by, NEW.updated_by);
        IF (OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL) THEN
            v_op := 'SOFT_DELETE';
        ELSIF (OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL) THEN
            v_op := 'RESTORE';
        ELSE
            v_op := 'UPDATE';
        END IF;

        INSERT INTO glendale_audit_log (
            target_table, target_id, operation, actor_id,
            previous_version, new_version, previous_payload, new_payload
        ) VALUES (
            TG_TABLE_NAME, NEW.id::TEXT, v_op, v_actor,
            OLD.version, NEW.version, OLD.payload, NEW.payload
        );
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_glendale_records_audit ON glendale_records;
CREATE TRIGGER trg_glendale_records_audit
AFTER INSERT OR UPDATE ON glendale_records
FOR EACH ROW EXECUTE FUNCTION fn_audit_glendale_records();
```

---

## 4. FIREBASE REALTIME DATABASE SECURITY RULES (ANTI-DELETE & APPEND-ONLY AUDIT)

```json
{
  "rules": {
    "glendale_naf": {
      "records": {
        "$recordId": {
          ".read": "auth != null",
          ".write": "auth != null && root.child('roles').child(auth.uid).child('can_write').val() === true && newData.exists()",
          ".validate": "newData.hasChildren(['updated_by', 'updated_at_utc', 'version']) && (!data.exists() || newData.child('version').val() === data.child('version').val() + 1)"
        }
      },
      "audit_history": {
        "$logId": {
          ".read": "auth != null && root.child('roles').child(auth.uid).child('is_admin').val() === true",
          ".write": "auth != null && !data.exists() && newData.exists() && newData.hasChildren(['actor_id', 'operation', 'occurred_at_utc'])"
        }
      },
      "archives": {
        "$archiveId": {
          ".read": "auth != null",
          ".write": "auth != null && root.child('roles').child(auth.uid).child('is_admin').val() === true && !data.exists() && newData.exists()"
        }
      }
    }
  }
}
```

---

## 5. NGINX & GITHUB v2.0.0 DEPLOYMENT COMMANDS

### NGINX Rate Limiting & Reverse Proxy
```nginx
limit_req_zone $binary_remote_addr zone=glendale_rate:10m rate=15r/s;

upstream glendale_upstreams {
    least_conn;
    server 127.0.0.1:3000 max_fails=3 fail_timeout=15s;
    keepalive 32;
}

server {
    listen 80;
    server_name _;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        limit_req zone=glendale_rate burst=30 nodelay;
        proxy_pass http://glendale_upstreams;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### GitHub v2.0.0 Setup, Secret Check & Push Script
```bash
#!/usr/bin/env bash
set -euo pipefail

cat <<'EOF' > .gitignore
.env
.env.*
!.env.example
node_modules/
dist/
build/
*.log
*.dump
*.sqlite
*.db
.DS_Store
EOF

cat <<'EOF' > .env.example
APP_ENV=production
TIMEZONE_DEFAULT=UTC
DATABASE_URL=
FIREBASE_PROJECT_ID=
EOF

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if git grep -nE '(AIza[0-9A-Za-z\-_]{35}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----)' -- ':!.env.example' ':!.gitignore' 2>/dev/null; then
    echo "ERROR: Potential secret detected in repository files. Remove before committing." >&2
    exit 1
  fi
fi

git add .
git status --short
git commit -m "feat(v2.0.0): add GLENDALE NAF enterprise continuity, audit, and release rules"
git tag -a v2.0.0 -m "GLENDALE NAF v2.0.0"
git push -u origin main
git push origin v2.0.0
```

---

## 6. VIDEO CONTINUITY & COMPOSITING REFERENCE (PRE-ROLL / MID-CLIP / FFMPEG)

```bash
# Example sequential join (adjust D to actual pre-roll duration in seconds, offset = D - 0.3)
# Ensure both inputs have audio streams (or add anullsrc if a stream is silent) before acrossfade.
ffmpeg -i preroll.mp4 -i source.mp4 -filter_complex \
"[0:v]scale=1920:874:force_original_aspect_ratio=increase,crop=1920:874,fps=60[v0];\
 [1:v]fps=60[v1];\
 [v0][v1]xfade=transition=fade:duration=0.3:offset=4.7[v];\
 [0:a]loudnorm=I=-21:TP=-3.7,atrim=0:5[a0];\
 [a0][1:a]acrossfade=d=0.3[a]" \
-map "[v]" -map "[a]" -c:v libx264 -crf 16 -c:a aac final.mp4
```

---

## 7. MANDATORY SELECTION QUESTIONS FOR THE USER
Ask the user to confirm before finalizing implementation:
1. **Stack & Storage:** Which stack is GLENDALE NAF v2 using (Firebase Realtime Database / Firestore, PostgreSQL / backend API, or hybrid)?
2. **Enabled vs. Disabled Features:** From Section 1 (A–E), which capabilities should be turned **ON** vs. **OFF** for v2.0.0?
3. **Deletion, Audit & Roles:** Should hard deletes stay disabled (`deleted_at` / archive only), who can view audit logs/restore items, and what timezones should be supported?
4. **GitHub Target:** What is the target GitHub repository URL and branch name, and what files/folders should be excluded or included?