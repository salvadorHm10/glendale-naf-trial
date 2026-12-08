# Blueprint Coverage Matrix — Glendale NAF Trial (GitHub)

Reference: `reference/GLENDALE_NAF_Enterprise_Blueprint_v2.md` (kept verbatim, md5 e3d824e1826e3ad35c3adedf52fb2596).
Stack reality for this trial: GitHub Pages static hosting + Firestore/Auth (staging project) + one HTML file. Every blueprint item is mapped below as **Implemented** (working in this trial), **Adapted** (same guarantee, different mechanism that fits the stack), or **Reference-only** (requires a server this stack does not have; kept documented, not faked).

## A. High Concurrency & Traffic Protection
| Item | Status | How / Why |
|---|---|---|
| EDGE_CDN_CACHE | Adapted | GitHub Pages serves through its CDN with TLS; no custom invalidation control. |
| REVERSE_PROXY_LB | Reference-only | No origin server exists to balance; static hosting absorbs reads. |
| RATE_LIMITING_THROTTLING | Adapted | Firestore has no per-user rate rule; abuse is bounded by Auth + role-scoped rules + login lockout in the app. NGINX limits do not apply. |
| STATELESS_API_WORKERS | Adapted | The client is stateless; Firebase Auth tokens carry the session; Firestore is the shared state. |
| MESSAGE_QUEUE_INGESTION | Reference-only | No Kafka/RabbitMQ on a static stack; Firestore writes are direct. Peak-write bursts are a known V1 weakness already solved differently: field-level diff-sync writes only changed cells. |
| IDEMPOTENCY_KEYS | Implemented | Document ids are deterministic (`off_{division}_{id}`, `sup_{id}`, `oa_{seq}`), so a retried write targets the same document instead of duplicating it. |
| OPTIMISTIC_LOCKING_VERSIONING | Implemented (trial rules) | See `docs/firestore-rules-additions.md`: state documents carry `version`; rules reject an update whose version is not exactly previous + 1. Mirrors the SQL `version` contract in blueprint §3. |
| PESSIMISTIC_ROW_LOCKING | Reference-only | No SQL rows; Firestore transactions provide the equivalent for critical transitions. |

## B. Zero Data Loss, Immutability & Auditability
| Item | Status | How / Why |
|---|---|---|
| ACID_TRANSACTIONS | Adapted | Firestore batched writes / transactions are atomic per batch. |
| WAL_DURABILITY | Adapted | Managed by Firestore; not a client concern. |
| MULTI_REGION_REPLICATION | Adapted | Firestore (europe-west1) is Google-managed replicated storage; multi-region is a paid configuration, out of the free-tier rule. |
| NO_HARD_DELETE_POLICY | Implemented | Owner rule since 2026-12-04: leader deletions write tombstones (`deletedOfficerKeys`), data is not silently destroyed; Firestore rules deny deletes outside the tombstone flow. |
| SOFT_DELETE_LIFECYCLE | Implemented | Tombstones + archive snapshots; restore is an additive merge (proven live on 2026-12-08, rev 1413). |
| IMMUTABLE_AUDIT_LOG | Implemented | `audit` and `officerAudit` collections are append-only in the published Firestore rules (create allowed, update/delete denied for all roles). Equivalent of the SQL trigger in blueprint §3. |
| EVENT_SOURCING_SNAPSHOTS | Adapted | The real-time change recorder (SSE listener + journal + catch-up diffs) is the event stream; backups are the snapshots. |
| PITR_AND_IMMUTABLE_BACKUPS | Adapted | In-app rotating backups (backups collection) + recorder journal allow point-in-time reconstruction; Object-Lock immutability is a paid cloud feature, documented here as the gap. |
| CHECKSUM_INTEGRITY_VERIFICATION | Implemented (spec) | §8.3 of the addendum: JSON exports carry a SHA-256 of their canonical form; imports verify before accepting. |

## C. Identity, RBAC & Server-Side Security
| Item | Status | How / Why |
|---|---|---|
| SERVER_SIDE_RBAC | Implemented | Firestore rules derive the role from the verified Auth email (`<role>@glendale-naf.app`); UI visibility is never the enforcement layer. |
| STRICT_SCHEMA_VALIDATION | Implemented | Rules validate document shape on write (field presence/types per collection). |
| SECRET_AND_ENV_ISOLATION | Implemented | No secrets in code or repo: role codes live only in the owner's private documents, excluded from GitHub; `.env.example` ships empty. |
| CSRF_XSS_CORS_HARDENING | Adapted | Static file + Firebase SDK; output is rendered through the app's own escaping paths. Security headers are controlled by the host (GitHub Pages), not by NGINX config. |
| ABUSE_AND_VANDALISM_DEFENSE | Implemented | Append-only audit, watchdog + daily guard + weekly deep check (read-only monitors), build-stamp guard against stale clients, and the Dec-30 V2 cutover that makes stale-copy writes impossible. |

## D. Exports, Archives & Timezones
| Item | Status | How / Why |
|---|---|---|
| DETERMINISTIC_EXPORTS | Implemented | Fixed column/day order (Sat→Thu, م1 then م2), CSV/Excel/JSON/print from one state model; see addendum §8.3. |
| VERSIONED_SNAPSHOT_ARCHIVES | Implemented | `archive/{weekId}` written once at manual COL1 rollover, immutable by rules; historical content preserved literally. |
| UTC_STORAGE_LOCAL_RENDER | Implemented | UTC ISO-8601 in storage; Africa/Algiers rendering from the synced clock. Device-local time is never trusted. |

## E. GitHub Engineering & Release Governance
| Item | Status | How / Why |
|---|---|---|
| REPO_HYGIENE_AND_STRUCTURE | Implemented | This repo layout: `index.html`, `reference/`, `docs/`, `.github/workflows/`. |
| GIT_BRANCH_AND_TAG_WORKFLOW | Implemented | `main` + semantic tag `v2.0.0` on release (script in blueprint §5, adapted in README). |
| PRE_COMMIT_SECRET_SCAN | Implemented | CI workflow `.github/workflows/ci.yml` greps for key patterns and fails the run — the same patterns as blueprint §5. |
| CI_VALIDATION_PIPELINE | Implemented | CI checks: secret scan + HTML/JS syntax sanity + required-files presence. |
| ROLLBACK_RUNBOOK | Implemented | `docs/ROLLBACK-RUNBOOK.md`. |

## Sections 3–6 of the blueprint
- §3 PostgreSQL schema/triggers: **Reference-only.** Its guarantees (soft delete, version, append-only audit) are implemented above in Firestore form; the SQL itself has no database to run on in this stack.
- §4 RTDB rules: **Superseded.** Written for a `records/` tree that is not the live database; the live V1 RTDB keeps its own hardened rules, and V2 uses Firestore rules. Kept in the reference file for history.
- §5 NGINX: **Reference-only** (no server). The GitHub half of §5 is implemented (gitignore, env template, secret scan, tag flow).
- §6 Video continuity: **Implemented as working protocol** (forensics → anchors → native/external split → mandatory closing report); already used for the taxi insertion and the airport pre-roll pack.
