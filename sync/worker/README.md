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
