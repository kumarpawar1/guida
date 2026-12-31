# Guida closed Cloudflare D1 pilot

This is an experimental independent implementation of the Guida encrypted study relay. It is not enabled in the ordinary Community app, and does not replace the standalone Node/SQLite service. Licence journeys, forms, identity data, medical documents and government credentials never belong in the study backup.

## Protocol
- Routes: GET /health (liveness only); GET, PUT, DELETE /v1/channels/:id.
- 128-bit random opaque channel ID; bearer key is 256-bit lower-case hex. Only SHA-256 of the key is stored.
- Separate 256-bit `X-Guida-Pilot-Key` invite credential required on every data request. HTTPS, fixed origin allowlist, no cookies; no redirection.
- Client uses existing PBKDF2-SHA256 (600,000 iterations), AES-256-GCM and random salt/IV version-1 encrypted envelope. Cloud never decrypts. Only externally verified study-state schema should be uploaded.
- PUT requires exactly one precondition: If-None-Match: * for create, or If-Match: opaque ETag for update; DELETE requires If-Match. Stored revision increments; ETags are random 256-bit opaque values, fresh on every create/update (including recreate).
- Atomic conditional INSERT with occupancy predicate, UPDATE and DELETE with both token hash and ETag in their predicates. SQL constraints and triggers bound occupancy to 500. No read-then-write overwrite. A failed CAS yields 412 to the owner, 404 to an unknown/unauthorized channel.
- 413: encrypted JSON exceeds 786,432 bytes; **never truncate**. Export all study to an encrypted local file or use the independent relay. 507: admission full. 429: best-effort per-isolate rate-limit; 503: disabled, read-only upload, database or quota failure. The browser does not repeat ambiguous writes; review the cloud revision before retrying.
- No dynamic endpoints for static PWA requests. No provider logs or telemetry configured. IP and channel throttling is local to an isolate, not a global anti-abuse guarantee. Cloudflare sees traffic metadata. Provider limits, shared invite restrictions and additional reviewed edge abuse controls are needed before public enrollment.

## Run tests locally (no provider account)
```sh
npm ci --prefix sync/worker --ignore-scripts --no-audit --no-fund
npm test --prefix sync/worker
```
Miniflare/workerd and the actual D1 migration are used by synthetic tests. This is not a measurement of real Cloudflare CPU, storage, request limits or an actual deployed network.

## Enable only after account-plan verification and owner approval
Use the Free Workers plan, one dedicated D1 database and one dedicated Worker. Do not upgrade or enable billing. Copy the example to the ignored `wrangler.local.jsonc` with the actual authorized database ID and name; approved pilot origin only. Verify wrangler's pinned version in packaging/cloudflare. Run migration using Wrangler on the dedicated database (first rehearse locally), deploy in closed mode, enter a generated pilot secret using secure secret input, never a command line or Git. Verify independently with synthetic data before setting `SYNC_MODE=pilot`. Disable with closed mode; use read-only mode to permit already-authorized reads/deletions and pause uploads. Rotate invite on suspected exposure and restrict access. No real-user credentials or data in logs, issue reports or sample payloads.

Cloudflare D1 deployment and Workers settings must be inspected live. Provider limits and staged operational checklist: [Cloudflare deployment](../../docs/CLOUDFLARE.md). No service has been provisioned merely by this configuration.

## Database recovery
Schema 0001 uses a separate pilot DB. Before later migrations, use authorized D1 encrypted-record export to private storage, integrity-check, and test restore in isolated local D1. No destructive changes to a live DB without approval. Ordinary rollback uses a previous compatible Worker version; do not roll back schema destructively. Cloudflare Time Travel can retain deleted records for its retention period; a delete removes only the live row, not every provider backup. Local encrypted exports remain independent and usable without the relay.

## V2 live synthetic rehearsal (separate authorization)
`npm test --prefix sync/worker` includes the local Miniflare rehearsal of
`live-v2.mjs`: a genuine near-5 MiB AES-GCM round trip, 20-chunk manifest,
authentication and stale-revision failures, rejection of oversized backups
before networking, incomplete upload and fencing checks, and cleanup, including
injected lost responses. A single disposable channel and hard 70-request cap
reserve a cleanup budget. No actual provider requests occur in these tests.

The live probe has a pinned pilot Worker origin, no URL or user-file input,
and reads only the protected `PILOT_KEY` environment secret. Its diagnostics
are value-free; it emits no pairing, lease, passphrase, ETag, raw exception, or
payload. Do not execute it until the dedicated database is verified empty,
v2 deployment and Free quotas are reviewed, and the owner separately approves
one temporary synthetic-only key and pilot window. The optional GitHub workflow
runs only on an owner push to `infra/cloudflare-pilot-v2-validation` in the
canonical repository; the existing protected `cloudflare-pilot-validation`
environment must restrict the branch and require an owner/reviewer approval of
the exact commit. No secrets in command arguments, code, issue reports or PRs.

For diagnosis of a failed synthetic reservation only, the reviewed Worker may
set `SYNC_DIAGNOSTICS=enabled` temporarily while the one-channel pilot is open.
The response can then contain a fixed phase/fault category only when the
authenticated non-browser operator explicitly requests it; raw exceptions,
SQL and identifiers are never sent. This flag is disabled by default, must
be disabled again after the test, and is not an entitlement for real learners.
The probe also classifies a small, allowlisted set of 503 error bodies without
recording the body. The atomic transaction and generic error remain unchanged.

The probe attempts cleanup using known stage leases and a reviewed current
revision, then checks API absence. An ambiguous reservation response can leave
an expiring pending stage even when GET returns 404; this is reported as an
uncertain cleanup, never success. After any run (including timeout/cancellation),
independently inspect the dedicated D1 tables and counters, delete only approved
synthetic records as needed, close the pilot, remove temporary keys from both
providers, and verify closure. Local rehearsal does not prove live Worker CPU
or provider storage measurements.
