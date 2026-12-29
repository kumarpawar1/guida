# Reproduce the vendored JavaScript

Run `bash packaging/vendor/verify-bundles.sh`. Node and npm must be available; dependency downloads are pinned in `package-lock.json`. The script rebuilds into a temporary directory, compares exact bytes against `shared/static`, checks the scheduler library notices and fails on any difference. Nothing is changed in the app. No user data, private edition, or external credentials are needed.

- `memory-entry.mjs`: the original AGPL source entry recovered from the pre-monorepo Guida Android source. `ts-fsrs` 6.0.1, SRS Kit 1.0.1, esbuild 0.25.12, ES2020 target. Expected SHA-256 `7d8b325f3dbce7ef7a6fd86590ca63d7296afc69da0b75d3cadca4c2fec1dfc4`.
- `pdf-entry.mjs`: minimal reconstructed `pdf-lib` 1.17.1 re-export, esbuild 0.25.12, Chrome 80 target and minification. The output was independently matched byte for byte with the existing bundle. Expected SHA-256 `11dfc759bf487116d3cf4a2a8ed22dac9fe149b320328e223562022593fd8b0b`.
- Do not use the generated bundles as the sole source. Package sources are available from their pinned npm archives and upstream open-source repositories. Review dependency notices and advisories on upgrades. This verifies exact JS reproduction; it is not acceptance by F-Droid's independent build server.
