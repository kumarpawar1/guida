# Working on Guida

Help learners study Patente B in Italian and English, prepare their own paperwork in Milan and choose services they actually need. Preserve the independent study path, the Android application, static web app, offline archives and read-only agent protocol.

## Before editing

Read README.md, NOTICE.md, SECURITY.md, docs/OPERATIONS.md and the relevant tests. Start from the requested branch and examine git status. Preserve unrelated work. Use a short-lived branch and open a review with tests and any new source rights. Use no real personal data, credentials, signing files or production backups in prompts, screenshots, patches, sample data or Git. Do not send communications, pay fees or submit forms.

## Source and contracts

- Edit shared/static for common JavaScript, CSS, local datasets and images. Code is plain JavaScript with ordered scripts. Keep top-level side effects minimal. Use semantic buttons, keyboard focus, readable wrapping, alt text and the existing teal palette. Escape text at display time. Use integer cents and civil dates. Test month-end arithmetic.
- Update the two independent language columns of shared/content/concepts.psv together. Maintain stable identifiers. Preserve all original licences and register image credits before adding artwork. Reconcile test counts deliberately. Never substitute community scores for an official readiness decision.
- See shared/schemas and shared/static/flow.js for the two data contracts and workflow. Office links, evidence, status, deadlines, effective date uncertainty and source dates belong in journey.json. Keep a versioned copy under docs/regulations/releases with its digest. Verify government material directly before changing a rule. Keep unconfirmed transitional regimes conditional.
- Platform differences live in android/ui and web/ui. The Java wrapper is in android/app/src/main/java. Keep its asset allowlist, isolated bridge, permission limits, Keystore protection and external URL validation. Do not inline network content in its WebView. Preserve in-place upgrades for a given application ID and signing identity.
- Android and browser storage are separate. Schema changes must accept old data or migrate it on a copy. Preserve the original storage key for the personal edition. Give destructive resets a confirmation. Never collect identity fields in the learning store.
- MCP lives under mcp. tools/prepare.cjs reads the assembled client and derives the index, exact chapter links and local PNG figures. Expose read-only tools without user identifiers or a hidden session database. Preserve JSON-RPC, stdio and Streamable HTTP tests. Do not rely on third-party AI services for scoring or administrative requirements.
- Generated directories are disposable. Run `python3 scripts/assemble.py` once before parallel build steps. It resets both clients and the MCP outputs. Never edit generated folders as the sole source. Do not publish a personal build or place a private pack inside the tree.

## Check and release

Run `bash scripts/build-web.sh`, `python3 tests/check.py --public`, `python3 tests/browser.py`, `bash scripts/test-android.sh` and the MCP sequence from README. Use a clean Git clone to verify reproducibility. Review npm audit, Android lint, actionlint, both viewport widths, offline reload, signs, quiz feedback, official-link handling, privacy deletion, all 19 stages and study parity. Stage changes and run `python3 tests/safety.py --index`. Restore the Git index if a check fails before release.

Use pinned workflow actions and a minimal permission block. Keep release signing behind the protected environment. No signing from PRs. Publish only tested Community artifacts and their source. Keep a rollback reference. Verify the deployed URL before declaring success. Report untested hardware, external integration limits and any costs. Owner confirmation is required for payments, irreversible operations, new licensing terms or publishing personal data.

## Independent critique gate

For substantial changes, use [review/AGENT.md](review/AGENT.md) as a read-only independent reviewer profile. Reproduce critical/high findings with synthetic data, hand the report to a separate implementer, add regression tests, then request independent re-review before merge. Document deferred findings and limits in [docs/CRITIQUE.md](docs/CRITIQUE.md) or subsequent dated reports. Do not upload student records or use unapproved paid AI services.
