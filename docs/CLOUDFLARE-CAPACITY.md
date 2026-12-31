# Optional encrypted synchronization — Free capacity and operating checklist

Status: planning for the reviewed bounded chunk protocol candidate, **not an authorization to enable synchronization**. The previously deployed v1 pilot has a separate 768 KiB envelope limit and remains subject to its own configuration. Neither local measurements nor the model below are guarantees of deployed Cloudflare CPU, D1 size, pricing, availability or real-user capacity. Any production or real-user activation requires owner authorization and the live regressions in [CLOUDFLARE.md](CLOUDFLARE.md).

## Published ceiling review (30 December 2026)

Rechecked the provider's [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/) and [GitHub Codespaces billing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces). See [CLOUDFLARE.md](CLOUDFLARE.md) for deployment gates and actual-account checks. Recheck these figures against the actual account and current provider terms before deployment; this review did not use an account or provision any resources.

| Resource | Published Free planning ceiling |
|---|---:|
| Worker requests | 100,000/day, account-wide |
| CPU per Worker invocation | 10 ms |
| D1 reads / writes | 5,000,000 / 100,000 rows/day, not queries |
| D1 single database / account total | 500,000,000 / 5,000,000,000 bytes (conservative decimal interpretation) |
| D1 databases / individual row, string or blob | 10 / 2,000,000 bytes |
| Pages builds | 500/month (connected builds); verify actual upload/build accounting |
| Pages files / one asset | 20,000 / 25 MiB |
| Personal GitHub Free Codespaces | 120 core-hours / 15 GB-month each month, subject to personal account |

Static ordinary learning requests served by Pages don't consume the dynamic Worker quota. Standard public GitHub-hosted CI runners are free; monitor actual usage/retention, do not assume public repositories make larger runners, private projects, or other storage products free. Other Worker/Function/D1 activity in the same account competes for allowance. Never turn on paid tiers, payments, automatic upgrades, add paid storage/compute, or rely on promotional credits. Optional online operations must be allowed to fail; no cloud dependency for questions, practice, mock exams, feedback or progress.

## Independent local measurement

From the repository root with Node 24 (no credentials or network):

```sh
node scripts/measure-sync-backup.cjs
python3 scripts/quota-report.py /dev/null --self-test
```

Executed on Node v24.24.0 on 30 December 2026. Script constructs wholly synthetic score/memory/deck/lex/exam records referencing stable public question/word indices, uses the **actual** Guida AES-GCM/PBKDF2 serializer and authenticated decrypt, splits the serialized UTF-8 bytes at 256 KiB boundaries, reassembles and checks the byte hash, then verifies complete decrypted-state equality. Records are synthetic examples shaped like study state; this is not a full app import/restore or network protocol test. No raw backup, password or ciphertext is printed. The timings are client wall time on one local runner, not Cloudflare CPU or mobile performance. All eight round trips passed.

| Synthetic payload | Serialized encrypted bytes | 256 KiB chunks | v1 768 KiB limit | 5 MiB candidate limit |
|---|---:|---:|---|---|
| 100 scored questions | 45,118 | 1 | fits | fits |
| 500 scored questions | 223,254 | 1 | fits | fits |
| 1,000 scored questions | 445,918 | 2 | fits | fits |
| 2,500 scored questions | 1,113,918 | 5 | exceeds | fits |
| 7,070 scored questions | 3,149,094 | 13 | exceeds | fits |
| Heavy: all 7,070 scores, 6,214 saved words and corresponding lex entries, 40 mock histories | 4,901,886 | 19 | exceeds | fits |
| Transport padding only, largest fitting encrypted envelope | 5,242,878 | 20 | exceeds | fits |
| Transport padding only, next encrypted envelope size | 5,242,882 | 21 | exceeds | exceeds |

The heavy sample is representative high coverage, **not the absolute largest valid study history**. The last two samples deliberately use padding unrelated to app state; they prove serializer/envelope framing boundaries only. The rejected transport-size sample still encrypts/decrypts locally: the cloud envelope ceiling must never truncate progress, and export/import and the standalone relay remain alternatives. No compression assumed. Per-provider actual row overhead and deployed Worker CPU must be verified separately. Base64/JSON expansion is included in the measurements.

## Hard capacity budget and admission

Candidate budgeting assumptions: 5 MiB (5,242,880 bytes) of **serialized encrypted envelope**, maximum 20 chunks of 256 KiB, at most one visible generation and one staging generation per channel. A chunk fits comfortably below D1's 2,000,000-byte individual value/row ceiling even with metadata. Do not retain obsolete generations indefinitely. At 30 pilot channels, worst reserved payload bytes are:

```text
30 × 2 × 5,242,880 = 314,572,800 bytes (300 MiB)
314,572,800 ÷ 500,000,000 = 62.91% of one free database
```

The SQL candidate also enforces a 400 MiB (419,430,400-byte) hard logical total of committed + reserved envelopes, including legacy data. The lower 30-channel limit is mandatory when v2 is active. Actual DB size is a separate provider metric. Shared NAT users may receive 429: the per-isolate IP/channel limiter allows 90 authenticated operations/minute, and a full upload/download can use 43.

That leaves ~185 MB raw headroom for rows, manifests, access control, indexes, SQLite pages, temporary churn and other data, **not a guaranteed allocated database size**. Measure the actual D1 database including overhead. Count any retained legacy-v1 channels or old generations against storage before accepting new ones. The old v1 max of 500 channels is not safe for worst-case 5 MiB chunked storage. Start at the smallest reviewed number of synthetic channels (typically one), keep access invitation-only, never increase the configuration solely based on this arithmetic. Refresh cap after review of live actual size, CPU, quota, concurrent tests and account-wide usage. Preserve encrypted exports independently; don't treat provider Time Travel as the only recovery mechanism (currently seven days Free).

The operational quota script has **separate** legacy and candidate profiles. Changing its options does not change deployed limits. For example:

```sh
python3 scripts/quota-report.py --profile legacy-v1 --channel-cap 1 metrics.json
python3 scripts/quota-report.py --profile chunked-v2 --channel-cap 1 metrics.json
python3 scripts/quota-report.py --profile chunked-v2 --scenarios --channel-cap 30
python3 scripts/quota-report.py --profile chunked-v2 --scenarios --envelope-bytes 4901886
```

`--limits reviewed-limits.json` allows a verified narrower ceiling (never a higher one). Unknown metrics cause an error; missing metrics are explicitly unverified. Valid inputs are numerical aggregates, never live backup contents, channel IDs, account identifiers, credentials or logs. An example file with **illustrative numbers only**:

```json
{
  "worker_requests_day": 240,
  "worker_cpu_ms_invocation": 3.2,
  "worker_errors_day": 1,
  "d1_reads_day": 480,
  "d1_writes_day": 120,
  "d1_database_bytes": 10000000,
  "sync_channels": 1,
  "sync_staging_channels": 0,
  "backup_envelope_bytes": 4901886
}
```

## Demand scenarios (illustrative, no live load testing)

Assume 20% of all learners study daily, 5% enroll in optional sync, 40% of enrolled synchronize on a day, two **full upload + download** cycles per active synchronizer on that day. Normal study yields zero dynamic calls. At a full-sized 20-chunk envelope assume manifest request + 20 downloads + reserve + 20 uploads + commit = 43 authenticated operations per cycle. Budget an additional OPTIONS request per operation (pessimistic browser preflight assumptions). For provisional D1 workload planning only, budget four rows read per operation and `4 × chunks + 16` rows written per full cycle, to allow for metadata and some index work. These are **heuristics**, not proof of actual billed statement costs or maximum operations. SQL scans, indexes, retries, failures, abuse, conflicts, staging cleanup and other account usage may exceed them; replace with actual aggregate provider data for continued operation. Pilot cap limits admitted channels, not total learners.

| Total learners | Daily learners | Requested sync channels | Requested daily sync users | Unrestricted dynamic requests/day | Unrestricted reads/day* | Unrestricted writes/day* | Max unrestricted stored payload (MiB)** |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 20 | 5 | 2 | 344 | 688 | 384 | 50 |
| 1,000 | 200 | 50 | 20 | 3,440 | 6,880 | 3,840 | 500 |
| 5,000 | 1,000 | 250 | 100 | 17,200 | 34,400 | 19,200 | 2,500 |
| 10,000 | 2,000 | 500 | 200 | 34,400 | 68,800 | 38,400 | 5,000 |
| 50,000 | 10,000 | 2,500 | 1,000 | 172,000 | 344,000 | 192,000 | 25,000 |
| 100,000 | 20,000 | 5,000 | 2,000 | 344,000 | 688,000 | 384,000 | 50,000 |

*Estimated row workload only, not metered billing. **Two maximum generations per channel; database overhead not included. Unrestricted demand is intentionally NOT served by the pilot. At 1,000 total learners and up, admission in this model stops at 30 channels: 12 active synchronizers, 2,064 dynamic requests/day, 4,128 estimated reads, 2,304 estimated writes and 300 MiB max payload. If all 30 synchronize daily at the modeled cadence, this rises to 5,160 requests, 10,320 estimated reads and 5,760 estimated writes/day. This does not establish that the Free Worker can process any individual 256 KiB operation in 10 ms. Remain closed until that is verified with a small synthetic test. 100,000 total offline learners is a scenario, not an experimentally demonstrated traffic capacity or a commitment of service.

## Minimal operator check (phone browser; no additional API consumption)

- Before initial deployment and at least weekly during a pilot (daily during activity spikes or investigation), open Cloudflare's account Billing/Subscriptions and Limits/Usage dashboards; confirm Free and no paid products. Check UTC quota time windows. Inspect Worker aggregate request counts, CPU (highest observable percentile/maximum, label its source), error/throttle counts; D1 aggregate rows read/written, database size and account storage; Pages build count, current published files and asset sizes. Include other services sharing the account. If a number cannot be measured, leave it null, not zero.
- Obtain aggregate counts of admitted active and staging channels, payload totals/maxima and largest chunk from the actual service/schema through authorized operational access. Prefer an indexed aggregate or an existing provider metric; **no always-on per-request analytics writes**, raw backup inspection, per-user logs or public health endpoint that reveals state. Do not add a periodic Worker to collect these metrics. Never query real backup content. Account limits do not imply an operational metric endpoint exists. If unavailable, keep the value unverified.
- Check GitHub [billing/usage](https://github.com/settings/billing) for Actions and Codespaces, actual account included usage and pricing, artifact retention. Stop/delete idle Codespaces after preserving source in Git, use the free browser editor when practical. Disable optional prebuilds and paid or large runners. This tool tracks ordinary public runner minutes/artifact bytes as observations only, not fabricated quota percentages. No automated quota probing; review actual dashboards instead.
- Save manually collected aggregate values only to an ignored local report wherever possible; `quota-report.py` runs entirely offline. `worker_cpu_ms_invocation`, `backup_envelope_bytes` and `sync_largest_chunk_bytes` are individual-operation maxima (with supplied measurement context), not the whole account's availability. At a per-object hard cap, reject larger individual operations; do not treat a permitted exactly-at-limit payload alone as a global quota outage.
- At 50% **monitor** (check trend, actual limit and other account use); 70% **review** (warn maintainer, freeze pilot expansion, investigate); 85% **restrict** (pause new admissions/uploads and nonessential builds, allow only deliberately verified download/delete if feasible); 100% **stop** affected optional cloud features (closed deployment or provider rejection; never spend). Missing measurements cannot prove safety; require actual account verification before reopening a pilot. Keep local exports and offline study available throughout. Do not conduct live tests to deliberately exhaust free quotas.
- These are operator actions, not autonomous enforceable billing alarms. Use provider hard Free limits as the ultimate safeguard. A checked-in script cannot guarantee billing protection, and account/plan settings cannot be inferred from its numbers. Production activation still requires the separate approval gate. If read-only controls or their upload staging behavior differ in a specific release, prefer closed mode and local export until reviewed.

For exact configuration, rollback and old-origin migration, consult [CLOUDFLARE.md](CLOUDFLARE.md), [OPERATIONS.md](OPERATIONS.md), the reviewed release documentation and the standalone relay's README. Do not delete the original GitHub Pages data or endpoint.
