# Independent critique and remediation · 5.0.1

**Baseline**: public Community main commit `93f64822defaa2515f389772969b58c34be32372`. Independent reviewer operated read-only on a separate source copy. All tests use synthetic data. No government rule, official answer key, licensing terms, signing identity or personal records were changed.

| ID | Priority | Reproduced finding | Remediation & regression |
| --- | --- | --- | --- |
| C01 | High | `shared/static/flow.js` accepted arbitrary operational fee/deadline/code edits; Android/web activated local custom rules. | External JSON can only confirm the reviewed release byte-equivalent values (JSON key order ignored). Saved journey fields and actual expenses preserved; differing prior rules ignored, fee checks reopened when code/amount differed, and review prompt shown. `web/scripts/licence.cjs` rejects modified fees, dates, source links, instructions and training data; checks migration. |
| C02 | High | `web/ui/practice.js` stale tab could overwrite another tab's entire study history merely by rendering. | Snapshot compare-and-set with Web Locks when supported, storage-event warning, no blind overwrite, explicit export/reload; older browser fallback uses snapshot checks but cannot guarantee atomic writes. `tests/study-storage.cjs` and two-tab browser regression. |
| C03 | High | `shared/static/backup.js` restored mock exams with practice-only IDs and future starts, invalid history could count as evidence. | Active mocks must use official IDs, valid start and no completion mark. Completed records require valid clocks; invalid exam records are dropped with a visible reminder, other study data is kept. Valid legacy nonofficial results are labeled practice-only. Coach excludes overlong/future mocks. `tests/restore-exam.cjs`, `tests/coach.cjs`. |
| C04 | Medium | `coach.js`, `ui.js` reversed language semantics; global keys could grade answers from navigation focus. | Correct Italian-first helper calls; V/F only on focused answer controls, arrows scoped to question. Browser regression. |
| C05 | Medium | `web/ui/app.js` retry used inline JS rejected by the CSP. | Attach handler from allowed script, do not relax CSP. Browser simulates failed bank fetch then retries. |
| C06 | Low | Translation audit mismatched decimal commas/dots and clock notation. | Normalize locale numeric punctuation and leading zeros; review cues only; no question or translation edits. Numeric cues reduced from 146 to 3 in current run. |
| C07 | Low | Older bandwidth model based on 7 MB. | Updated to ~18.4 MB uncompressed, 60 current cache assets; historic QA figures labeled. |

## Positive review

Shared offline-first data, separation of official and independent questions, conservative readiness estimates, restricted native container, local encrypted licence records, versioned regulatory data and protected signing are valuable. Preserve these.

## Remaining work

Human bilingual content and regulatory review, screen-reader/real device testing, external YouTube playback and iOS installation, permanent owner-controlled signing, opt-in synchronisation UI and secure deployment, signed independent regulatory updates, verified provincial expansion. Reviewed data can still be updated independently in the source database and distributed by a reviewed build; unauthenticated runtime replacement is disabled. Local storage conflicts are deliberately not auto-merged; preserve an export and close old Guida tabs before reload. An old pre-fix tab does not participate in locking. No production key, hosting subscription or model API was provisioned.

See [reusable critique agent profile](../review/AGENT.md) and current GitHub Actions results for verification. The critic's reproduced findings and source patches are not a certification.
