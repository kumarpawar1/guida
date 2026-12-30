# Optional Android encrypted synchronization candidate

**Not enabled in the normal Android app. Not a real-user release.** Guida Community
remains offline-first. This separate, debug-signed pilot candidate is for authorized
synthetic testing only. It does not activate the Worker, create a database, add a
production signing key or change the normal Android package identifier. The test-only APK has its own .pilot suffix.

## Security and protocol

- Standard debug and release builds and the manual/F-Droid build retain the original
  manifest, no INTERNET permission, no sync endpoint resource and no registered
  native network bridge. No changes to the Guida package, current version or signing
  policy. The local WebView still has `setBlockNetworkLoads(true)`, the local-asset
  allowlist, strict CSP and mixed-content/file access disabled.
- A separately invoked Gradle build type `pilot` overlays only INTERNET permission,
  an obvious pilot label, an isolated .pilot application ID and the reviewed compile-time endpoint. WebView debugging is disabled in this variant. Configuration accepts
  HTTPS `workers.dev` origins with two DNS labels only, not ports, userinfo, paths,
  arbitrary hosts or credentials. The normal Gradle invocation does not even create
  this variant. The pilot build refuses the restricted personal course pack.
- The prototype reuses the shared encrypted study transfer client with explicit
  `chunked-v2` protocol (5 MiB max encrypted envelope). It supports only the approved
  v1/v2 relay path patterns and HTTP methods. Native Java validates the full URL against
  the compile-time origin, exact hex pairing credentials and revision preconditions,
  per-route request/response sizes, and permitted headers. Staged v2 writes/abort also
  require the server-issued strong upload lease, fencing expired sessions. No arbitrary request header
  passthrough or remote WebView assets/pages; redirects fail. Native network requests use
  platform TLS verification and explicit timeouts, one in-flight request, no response
  cache, and no diagnostic logging of credentials or data. No cookies or Origin header
  are supplied by the app. A failed transfer can be ambiguous: do not automatically
  retry mutations; review cloud revisions before trying again.
- The user must actively consent and supply an invitation, channel, access key and
  passphrase. Everything lives in the foreground panel/session only, not native
  preferences, databases, logs or Android AutoFill. The sensitive panel excludes
  screenshots via FLAG_SECURE. Backgrounding or closing clears keys and cancels
  requests; the native bridge independently rejects new requests while paused. JavaScript/Java immutable strings cannot be guaranteed to be overwritten.
  Do not share real invitation/keys in chat.
- Only the existing local study-state schema is encrypted, including learning responses.
  The separate Android Keystore-backed licence journey store is never read for sync.
  Identity, documents and government credentials are outside the study schema; learners
  should avoid entering personal details into free-text practice answers. Backups and
  sync do not remove separate licence information.
- Before upload or restore, an active timed exam, unreadable/stale local storage,
  incompatible exam history or missing course records cause rejection. The downloaded
  review compares question/word/exam counts, warns that this is a full study replacement
  (no merge) and requires express confirmation. A native compare-and-set checks the
  reviewed exact snapshot against stored progress and synchronously commits before
  replacing UI state. If disk write reports failure, the app attempts to restore its
  previous preference and warns rather than claiming success. Keep a separate encrypted
  local backup first; export is in Study settings → Encrypted transfer. Export opens
  Android's document picker, so reconnect/re-review afterward if doing this during a
  pilot. Normal local import/export remains unchanged.
- The backend sees network metadata, time and encrypted sizes, not the decrypted
  study contents. Pilot keys, passphrases and decrypted candidate state are never
  persisted by this module; historical provider copies may retain ciphertext
  temporarily after deletion. When the cloud is unavailable the study app remains
  fully functional offline.

## Build and verification

Follow the existing pinned JDK 17/Gradle 8.13/Android SDK 36 setup. In a clean community
checkout run:

```sh
python3 scripts/assemble.py
cd android
# Default, offline distribution path
gradle :app:assembleDebug :app:assembleRelease :app:bundleRelease
# Synthetic-only, non-deployable test variant (inert placeholder)
gradle -PguidaSyncEndpoint=https://synthetic.invalid.workers.dev :app:assemblePilot
```

For an approved pilot test replace the inert placeholder with the reviewed exact
staging endpoint **only at build time**. Never provide the invitation key as a build
argument; it belongs only in the foreground test panel. Do not enable the real relay
or distribute this variant without the separate approval and verification gates.
The APK is `android/app/build/outputs/apk/pilot/app-pilot.apk`. The usual debug signer is test-only; the pilot uses its own application ID and local store, not an update to the normal app. Use a disposable emulator or test device with synthetic progress and exported backup. The placeholder endpoint is explicitly denied by the native request policy, regardless of DNS. No production key is generated here.

From the root after assembly, `bash scripts/test-android.sh` now additionally runs a
pure JVM policy test and synthetic JavaScript bridge tests, checks default APKs have
no INTERNET permission, builds an isolated pilot APK against an inert origin and
checks its permission and isolated identity. The normal published APK/AAB paths are unchanged.
The manual Android build continues to compile the native classes with no endpoint
resource or INTERNET permission and cannot register the pilot bridge.

## Remaining qualification before real-user activation

Test the actual pilot APK on a disposable Android emulator and device with a synthetic
cloud channel: pairing, exact ETags, v2 upload/download, cross-platform restoration,
wrong keys/passphrase, conflicts, large envelopes, background cancellation, attempts
to contact an unauthorized host and rollback to offline study. Verify the emulator's
System WebView supports the existing Web Crypto/AbortSignal APIs. Review Android
signing strategy, storage failure behavior, transport lifecycle and provider quotas
independently. No live pilot contact, emulator execution, SDK build or signing has
been performed locally in the restricted development executor. The new pilot must
not be published as a production or F-Droid build.
