# Zero-cost Cloudflare migration: staged deployment and operations

**Status:** implementation candidate, not an activated service or production migration. Keep the existing [GitHub Pages site](https://kumarpawar1.github.io/guida/) and its data indefinitely. No paid plan, purchases, billing method, auto-upgrade, custom domains or R2. Never activate real-user sync or replace the primary site until the owner explicitly approves a verified pilot.

## Architecture and portability

```mermaid
flowchart TD
 Git[GitHub canonical source / protected main] --> CI[Free public-repository standard runners]
 CI --> Web[Verified web/dist artifact]
 CI --> Android[Existing APK and AAB / signing separate]
 CI --> MCP[Node MCP / Docker and stdio]
 Web --> GH[GitHub Pages fallback]
 Web --> CF[Dedicated Cloudflare static Pages preview]
 CF --> Local[Browser: offline course and local progress]
 GH --> LocalOld[Separate origin: existing progress]
 LocalOld -->|Explicit encrypted export / import| Local
 Local -. optional closed synthetic pilot only .-> Relay[Dedicated API Worker]
 Relay --> D1[One bounded D1 database]
 Local -. optional independent operator .-> Node[Node 24 / SQLite relay, Docker]
```

Cloudflare Pages is entirely static: no catch-all Worker, Pages Functions or dynamic middleware. Asset requests, quiz answers, learning and mock exams never invoke the relay. The existing service worker caches static assets only. Cloudflare canonicalizes index.html to the directory URL, so the first precache fetch uses the scope root and stores the result under the existing index.html key; no redirect relaxation for assets. Build remains `python3 scripts/assemble.py && bash scripts/build-web.sh`. Node/SQLite remains independently usable; no remote MCP service is needed. Android package identity and local WebView remain unchanged; Android has manual encrypted transfer, not integrated network sync. No internet permission is added here.

## Verified public plan limits (30 Dec 2026)

Sources: [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/), [GitHub Actions billing](https://docs.github.com/billing/managing-billing-for-github-actions/about-billing-for-github-actions), [Codespaces billing](https://docs.github.com/billing/managing-billing-for-github-codespaces/about-billing-for-github-codespaces). Recheck current official terms and actual owner account dashboard before every activation. Public quotas do not establish account-specific free configuration.

| Resource | Published Free ceiling |
|---|---:|
| Static assets, ordinary requests | unlimited/free |
| Worker dynamic requests | 100,000/day, account-wide |
| Worker CPU per invocation | 10 ms |
| D1 row reads/day | 5,000,000 |
| D1 row writes/day | 100,000 |
| D1 total account storage | 5 GB |
| D1 database size, free | 500 MB |
| D1 databases, free | 10 |
| D1 row/string/blob | 2 MB |
| Pages builds/month | 500 |
| Pages files/project | 20,000 |
| Individual Pages asset | 25 MiB |

Public GitHub standard-hosted runner minutes are free for public repositories; private/larger runners and paid storage are not authorized. Personal GitHub Free Codespaces allowance: 120 core-hours and 15 GB-month each month, subject to actual account; use a 2-core machine, stop when idle, shut down/delete unneeded workspaces, keep backups in Git. Browser editor github.dev uses no Codespace. Use a zero spending limit/no payment method when possible; confirm actual billing state.

## Owner-only initial authorization, from a phone

1. Open [Cloudflare dashboard](https://dash.cloudflare.com/), sign in or create a free account at [signup](https://dash.cloudflare.com/sign-up). Complete login/2FA there; never share credentials in chat.
2. Check billing/subscriptions and Workers plan: Free, D1 Free, no paid storage/compute/domain, no automatic upgrade/pay-as-you-go. If the account is paid or cannot be verified, stop; continue using GitHub Pages and the standalone build. Do not consent to charges.
3. In Workers & Pages create a **Direct Upload** project named `guida-migration-preview`, production branch `staging-only`, without a Git source or custom domain. No production site should use this project. If the dashboard cannot set this branch, use the reviewed Wrangler version to create it with `wrangler pages project create guida-migration-preview --production-branch staging-only` after free account verification. Do not deploy from arbitrary branches.
4. Either upload the verified artifact's extracted directory using Pages dashboard (manual initial staging; confirm directory contents and limits first), or use the pinned deployment tool below. For the pipeline, create an account-scoped API token for **Cloudflare Pages Edit** only (no DNS/billing/Workers/D1 changes and no global API key). GitHub environment `cloudflare-preview` must restrict branch to main, require the owner's review where available, store `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` directly as environment secrets and set environment variables `GUIDA_CF_PREVIEW_ENABLED=enabled` plus `GUIDA_CF_FREE_REVIEWED_UTC=YYYY-MM-DD` (current checked UTC date, at most seven days old).
5. First staging only: review the open migration branch's PR, check both web/Android checks and emulator workflow; use the verified-artifact script. Do not merge solely to make workflow_dispatch available. Later, the owner can explicitly dispatch the workflow **from main**; no PR code runs with secrets and nothing happens automatically. A failed gate does not alter the established site.

GitHub integration is CI-derived Direct Upload instead of a broad Cloudflare GitHub App access grant, so Pages has no repository-write rights; do not activate both duplicate native builds and Direct Upload.

## Reviewed static artifact and deployment gate

Select the exact successful `verify.yml` pull_request run (same repository, current PR head, open against main); both required jobs must have succeeded. Find the preview artifact named `preview-PR_NUMBER`, record its GitHub REST API published SHA-256 digest and CI run ID. Its short retention requires deployment before expiry. The deploy tool downloads the exact artifact and verifies the digest, rejects anything outside the currently reviewed static allowlist and asset constraints (optional .nojekyll is harmless; GitHub artifact uploads omit hidden files by default), checks Community edition and disabled sync CSP, and records each file SHA-256. It never uploads the repository, private packs, signing data, caches, personal installation or unrelated archives. The only approved ZIP in the static build is the existing CI-vetted public Guida.zip.

```sh
# Cloud shell, authenticated gh; choose exact real values, never paste tokens into chat.
python3 packaging/cloudflare/preview.py prepare --pr PR_NUMBER --run RUN_ID \
  --head HEAD_SHA --digest ARTIFACT_SHA256 --output /tmp/guida-preview \
  --record /tmp/guida-preview.json
npm ci --prefix packaging/cloudflare --ignore-scripts --no-audit --no-fund
# Run only after scoped credentials are securely available and fresh Free check is recorded.
python3 packaging/cloudflare/preview.py deploy --pr PR_NUMBER --run RUN_ID \
  --head HEAD_SHA --digest ARTIFACT_SHA256 --output /tmp/guida-preview \
  --record /tmp/guida-preview.json
```

Deploy only verifies and uses a pre-created Direct Upload project. It checks every artifact hash again and refuses a different project/production branch/custom domain. It uploads to `migration-pr-PR_NUMBER` preview branch, never `staging-only`. The manual workflow passes input values via environment, not expressions interpolated as shell source. It uses standard runners, pinned actions and Wrangler lockfile. Cloudflare credentials are not used in artifact retrieval or npm installation. There is deliberately no production Cloudflare deployment workflow. If Pages disallows a required asset or project mode, **stop**, do not split/drop files or upgrade. Preserve exact deployment URL and commit/artifact digest for rollback. Old previews may have publicly reachable URLs; use a dedicated synthetic site and do not enter personal data.

Check real HTTPS response, route/static content type, CSP and service worker update, compare representative fetched bytes (index via canonical root, manifest, sw.js, data JSON, JS, font, ZIP) with recorded SHA-256, test mobile/desktop online/offline and manual migration on synthetic state. An uploaded preview is not a verified preview; keep old GitHub endpoint primary. If a candidate fails, use the previously verified immutable preview URL or re-upload its exact pinned artifact; do not change GitHub or users' storage. Never clear site data as a rollback.

## Closed synthetic Worker/D1 pilot

Only after a separate static preview passes, create one D1 database in the verified Free account. Copy `sync/worker/wrangler.example.jsonc` to ignored `sync/worker/wrangler.local.jsonc`, bind the correct database ID, keep `SYNC_MODE=closed`, `ALLOWED_ORIGINS=""` and `MAX_CHANNELS` at a conservative cap (start with 10 synthetic channels). Use Wrangler from the same package lock for migrations and deployment; run from `sync/worker`. Apply `migrations/0001_channels.sql` once locally, inspect and test, then apply remotely to the dedicated empty pilot database only. Do not use any existing learner data. Keep API token limited to this migration/deployment operation; store keys using Cloudflare secrets interface, not in Git, logs or plaintext local config. Use a random 32-byte pilot invitation key distinct from per-channel access keys. Do not disclose invitation keys in static JavaScript.

After testing with Miniflare, allow only exact HTTPS preview origin and set `SYNC_MODE=pilot` for explicitly authorized synthetic tests. The default web artifact contains no endpoint; an independently reviewed build can use `scripts/configure-sync-preview.py` to produce the separate synthetic build with the trusted endpoint and narrow CSP. Do not deploy this modified build through the static-only verified-artifact path above; validate, regenerate PWA fingerprint, review and deploy only to a separate synthetic test preview. No real learners or public activation. The API requires the pilot invitation key on every non-preflight operation; every channel access separately requires a random bearer key whose SHA-256 is persisted. Hash/opaque revision are not a passphrase or ciphertext key. Read the protocol in `sync/README.md`, test and independently review changes. ETags are opaque, random per mutation and protected by atomic conditional SQL at mutation time. SQL occupancy trigger and conditional INSERT cap channels atomically. Oversize backups are rejected, not truncated; local encrypted export and Node relay remain available. No client-side encryption is performed by the Worker.

D1 schema: `channels(id, token_hash, payload, revision, etag, updated)`; `occupancy` singleton count, updated by insertion/deletion triggers. See migration file for checks. Backup/export of whole database contains encrypted envelopes PLUS security-sensitive channel hashes/metadata: restricted, never public; practice restoring separately before using. Cloudflare backups may retain deleted rows for the provider retention period; deletion is not guaranteed instant erasure from infrastructure backups. Provider metadata observes request timing, IP, channel identifiers, transfer sizes; disable observability logs in pilot config and do not record request bodies, secrets, or study backups. The invitation key is an admission gate, **not** per-person identity or global rate/quota control. Per-isolate IP/channel limits are best effort only. No automated account plan audit or globally exact load/rate control is claimed. Provider hard limits protect cost only on verified Free accounts, not service availability. Review Cloudflare's privacy terms and data location before any real-user deployment.

## Zero-cost capacity estimates and controls

The initial hard envelope cap is 768 KiB serialized (786,432 bytes) including base64 JSON. It fits under D1 2 MB; Node default 5 MiB remains unchanged. 500 maximum-size channels use 393,216,000 bytes / 375 MiB solely for stored payload, ~79% of a conservative 500,000,000-byte database; metadata, indexes, SQLite page overhead and churn mean 500 is an upper pilot cap, **not** safe guaranteed occupancy. 10 first synthetic channels are preferred. Measure actual envelope sizes for representative and maximum synthetic study histories; oversized envelopes are explicitly refused, not silently truncated. Track database bytes, not just row count. Never put course content in D1 or introduce another billed service. Node backend can be self-hosted as described in sync/README.md.

Illustrative unmeasured demand model: 20% of total learners are daily active (normal study contributes **zero** dynamic requests); 5% of all learners register for optional sync, 40% of those sync actively each day; two cycles/day per synchronizer, each GET + PUT plus conservative two preflights. Assume eight dynamic calls, eight D1 row reads and four row writes per active synchronizer/day for ordinary successful UPDATE cycles, excluding retries, create/delete triggers, indexes and abuse. Storage uses the maximum serialized envelope size; table **does not** assume actually available storage or applied slot limits. Counts below are planning estimates, not measured provider billing.

| Total learners | DAU | Sync channels demanded | Active sync/day | API calls/day | Reads/day | Writes/day | Maximum payload storage demanded |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 20 | 5 | 2 | 16 | 16 | 8 | 3.75 MiB |
| 1,000 | 200 | 50 | 20 | 160 | 160 | 80 | 37.5 MiB |
| 5,000 | 1,000 | 250 | 100 | 800 | 800 | 400 | 187.5 MiB |
| 10,000 | 2,000 | 500 | 200 | 1,600 | 1,600 | 800 | 375 MiB |
| 50,000 | 10,000 | 2,500 | 1,000 | 8,000 | 8,000 | 4,000 | 1,875 MiB |
| 100,000 | 20,000 | 5,000 | 2,000 | 16,000 | 16,000 | 8,000 | 3,750 MiB |

Actual pilot hard cap is <=500 channels from schema + config (capacity rejected with 507), so higher scenarios require different reviewed design. Requests to all Workers/Functions share the account allowance. D1 charges row counts, not query counts; use provider metrics rather than estimates. Even if all 500 pilot channels synced daily, this illustrative cadence gives 4,000 dynamic requests/day, 4,000 reads, 2,000 writes, before abuse and other usage; CPU is a separate 10ms invocation risk. Local emulator performance does not prove real limits. Pilot must measure CPU near envelope cap on Free live Worker with a handful of synthetic requests only.

Operational dashboard check once daily during pilot, weekly for static-only (not via repetitive client polling): account Workers request/CPU/errors; D1 reads/writes/database size; occupancy and max envelope bytes via occasional authorized D1 query; Pages deployments and Actions/Codespaces usage; 429/503/error rate; no sensitive logs. Record only aggregate counts, selected plan and date, never channel IDs or credentials.

| Percent of **any** relevant shared quota | Operator action |
|---:|---|
| 50% | Normal monitoring, check trend and actual provider metrics. |
| 70% | Alert owner, reassess; lower MAX_CHANNELS to current occupancy to refuse new channels; avoid redundant builds. |
| 85% | SYNC_MODE=read-only (PUT paused; authenticated download/delete remain) and stop optional preview builds. Export local backups before any later suspension. |
| 100% | Provider Free quotas may suspend API/queries; set closed if possible, keep offline study and GitHub fallback. Restore only after verified Free quota resets, not with upgrades. |

No always-on monitoring jobs or additional cloud resources are provisioned. The thresholds are **operator runbook actions**, not automatic global quota control. The app uses explicit opt-in and bounded payload/requests, does not poll after errors, and preserves local progress during API unavailability. D1 resets and rate limits may change; protect against denial-of-service, not just cost. Never deliberately drive live quotas to exhaustion.

## Moving between website origins / troubleshoot

**EN:** GitHub Pages and Cloudflare Pages store study state separately. On the old website, Settings → encrypted transfer creates an encrypted backup. Keep the file and passphrase safely. Open the new verified preview, use Settings → Import and choose the encrypted backup. Review summary and confirm explicitly. Verify question history and settings on the new origin before switching; retain old site/data. For differing histories, export both separately before choosing which one to restore. Never upload administrative records, licences, government credentials or documents to the study relay.

**IT:** Le due origini salvano i progressi separatamente. Nel sito precedente usa Impostazioni → trasferimento cifrato per esportare una copia; conserva in modo sicuro il file e la passphrase. Nel nuovo sito verificato usa Importa, controlla il riepilogo e conferma esplicitamente. Verifica cronologia e impostazioni prima di cambiare sito; non cancellare i dati dal sito precedente. Esporta entrambe le versioni se sono divergenti. Non caricare documenti, credenziali pubbliche o dati amministrativi nel relay.

- 401/403/404: check correct approved origin, invitation and pairing; don't send keys in an issue/chat. 412: review and download remote state; never overwrite without explicit decision. 413: encrypted envelope too large; retain local export or use independent Node relay. 428: explicit ETag precondition required. 429: wait, do not loop. 503: pilot closed, provider quota or unavailable; continue offline. 507: channel cap reached; do not increase paid limits.
- For independent Docker, use the existing sync Dockerfile/compose.yml; persist SQLite with backup/restore and TLS/reverse proxy, set CORS exact, restrict access. See sync/README.md. MCP Node 24 stdio/Docker remain local. Oracle Always Free with self-hosted Coolify and Northflank Sandbox remain unprovisioned alternatives: check actual free persistent storage and billing restrictions before use; no assumed SLA.
- Recovery: retain Git commit and CI artifact digests, keep Community-only offline ZIP, separate encrypted local backups and securely stored passphrases, protected private storage for D1/SQLite operational data, no production keys in Git. Don't roll back schema destructively. Prefer a new immutable static build with old tested code if the prior preview expired. No existing public site or app data is deleted.

### Offline resource checks
`python scripts/quota-report.py aggregate-metrics.json` converts manually collected aggregate metrics into explicit normal/monitor/review/restrict/stop states, without invoking provider APIs, polling users or logging secrets. Unknown metrics remain unverified. It uses the published free ceilings (see dated sources above) and is an operational planning aid, not a billing control. The provider hard Free limits and account-specific review remain mandatory.

### Measured synthetic envelope sizes (30 December 2026)
A local test used the actual AES-GCM/PBKDF2 v1 sealing function and stable Community IDs, with a fully populated representative score/memory record (no real learner data). Measured serialized envelope bytes: 100 scores 40,334; 500 199,798; 1,000 399,134; 2,500 997,134; 7,070 2,819,038. A heavy synthetic state with 7,070 scores, 6,214 saved words and corresponding lex entries, and 40 mock histories measured 4,222,994 bytes. This is representative high coverage, **not an absolute worst-case bound**. Even 2,500 such scores exceed the pilot cap. The heavy example is within the Node 5 MiB default but not D1's 2 MB per-row limit. Cap rejection preserves full local state and encrypted export. A future chunk protocol with an immutable generation, verified chunk hashes and atomic manifest publication would be required before promising full-size cloud backup compatibility; it is deliberately not implemented in the closed initial pilot. No compression protocol or data loss is hidden behind the v1 envelope.
