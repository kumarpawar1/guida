# Optional encrypted study relay (experimental)

Guida's default remains local-only. This optional AGPL-licensed relay and transport module provide a foundation for user-controlled, cross-device study backups. They are **not** connected to the released Android app or PWA, and no public server has been provisioned.

## What works

- Two clients exchange Study Coach-compatible AES-GCM encrypted envelopes, using the existing PBKDF2-SHA256 (600,000 iterations) helpers.
- A randomly generated 128-bit channel identifier and 256-bit bearer access key establish a pairing. The server stores only a hash of the access key.
- Revision preconditions prevent two devices from silently overwriting one another. A conflict requires downloading, reviewing and resolving both versions; no automatic last-writer-wins merging.
- Authenticated retrieval, replacement and deletion, allowlisted browser origins, request limits, maximum channel count, and private SQLite storage.
- Dependency-free Node.js 24 runtime. Local unit/integration tests use synthetic data only.

## Run locally

From the repository root, with Node.js 24 or later:

```sh
node --test sync/tests.mjs
GUIDA_SYNC_DB=./private/study.sqlite node sync/server.mjs
```

By default the service listens on 127.0.0.1:8787 and permits no cross-origin browser clients. `GET /health` reports liveness only. Optional settings: `GUIDA_SYNC_ORIGINS` (comma-separated complete allowed origins), `GUIDA_SYNC_MAX_BYTES` (default 5 MiB), `GUIDA_SYNC_MAX_CHANNELS` (default 64), `GUIDA_SYNC_HOST`, `PORT`. The client enforces HTTPS except for localhost testing, disallows redirects and never sends cookies.

For independent self-hosting, run in a dedicated non-root service account with a private persistent database directory on an access-controlled network. A TLS-terminating reverse proxy must enforce authentication/access restrictions, rate and storage quotas and avoid logging authorization headers, channel URLs or bodies. Do not expose the experimental relay openly; anyone who can reach the endpoint can attempt to provision a new channel. Test recovery from encrypted database backups before relying on it. If using the sample Compose configuration, place a separately hardened HTTPS proxy in front; the port is bound to the local host only. The Compose recipe is provided for review, not runtime-verified here.

## Privacy and limitations

Although study payloads are encrypted end-to-end, the relay can observe access metadata, sizes, IP addresses, timestamps and opaque channel identifiers. The server cannot validate that ciphertext contains only allowed study data. Client code must export only the existing safe study-state schema and run Guida's existing restore validator before applying a pull. Do not include licence journey documents, administrative personal data, government credentials, medical information, or identity records. Use a high-entropy passphrase; encryption does not replace endpoint trust, and a weak passphrase can be attacked offline. The pairing access key and encryption passphrase are separate secrets; never include either in URLs, public repositories or logs. Loss of the passphrase means no recovery.

Deletion removes the active database record, not all historical backups or storage-layer copies. A malicious or unavailable relay may discard or roll back encrypted records. Store a local encrypted backup separately. The API does not provide accounts, background automatic sync, cross-device merge, recovery of password/key, push notifications, or guaranteed availability. The HTTP client is a transport utility; a user-facing explicit opt-in, pairing and conflict-review flow, retention controls, network/security review and deployment testing remain necessary before offering this publicly. Android currently needs no network permission for study. This change does not add one.

## Build and verification

`node --test sync/tests.mjs` uses real local HTTP and SQLite with the existing Guida crypto helpers to check encrypted round-trip, bad password and authorization, private file permissions, no plaintext at rest, revision conflicts, deletion, CORS, payload and channel caps, and rate limits. No external service or real user data is needed. See `server.mjs`, `client.mjs` and `tests.mjs`.

## Cloudflare adapter
The closed D1/Worker pilot is in [worker/](worker/README.md). It shares the browser transport and existing encrypted envelope; the Node relay remains the self-hosted reference. The pilot accepts 768 KiB serialized backups (not the Node default 5 MiB). Oversized study is not discarded; keep a manual encrypted export. Normal web builds and Android continue without any sync endpoint or network permission.
