# Release and recovery

## Local and hosted builds

Use the repository root commands from README. Gradle 8.13 is pinned to Android Gradle Plugin 8.11.1. The Linux SDK setup downloads Android platform 36, Build Tools 36.0.0, command-line tools and platform tools. Use the Android SDK only under its vendor terms. No vendor binaries are stored in Git. For verification, use a fresh checkout, then run tests/safety.py, scripts/assemble.py, the web and Android scripts and the MCP build in that order. Run `python -m playwright install --with-deps chromium --only-shell` in a test runner before `python tests/browser.py`. Preview mode bypasses offline caching. Test production with a fresh browser origin.

## Cloud editor recovery

The Codespaces configuration directly references the official prebuilt universal Noble image rather than building Android into a custom image. Its startup only assembles the reviewed Community static content and starts a private preview, using an already installed Node 24 runtime. The optional modes documented in README install pinned project dependencies or the Android tools in a non-public user directory; GitHub Actions still builds and verifies the Android artifacts independently. Run assembly-dependent modes sequentially in one checkout. If the editor enters recovery mode, review the creation log, preserve any work, then invoke **Codespaces: Rebuild Container** with the corrected configuration. See [GitHub's recovery instructions](https://docs.github.com/en/codespaces/developing-in-a-codespace/rebuilding-the-container-in-a-codespace) and the [official universal image documentation](https://github.com/devcontainers/images/tree/main/src/universal). No claim of successful recovery is made until the actual Codespace starts normally.

## GitHub

Keep protected main, passing **Course, web and MCP** and **Android checks and packages**, no force pushes and no branch deletion. Prefer reviews on maintenance PRs. The setup utility never overwrites existing rules. Use squash merges and enable Issues, Discussions, security reporting and dependency alerts. Standard hosted public runners only. Avoid privileged fork jobs. Review updated action SHAs together with release metadata. Supply no secrets to the build workflow.

For GitHub Pages use Actions as source, create an environment restricted to main and set the repository variable GUIDA_PAGES to enabled. Every main push deploys only after both build jobs succeed. PRs provide isolated static artifacts. A second free host can attach to the same repository for web previews using the Cloudflare Pages build command `python3 scripts/assemble.py && bash scripts/build-web.sh`, output web/dist and a production branch of main. Use no environment secrets. Use separate preview origins. A third-party hosting account and access grant are required. The hosted page applies a restrictive content security policy in the HTML itself. GitHub Pages has no configurable response headers. Frame ancestor and permissions policy controls require server headers. For stronger policy use the included _headers file on a compatible host or the local server behind an HTTPS proxy.

The page uses relative URLs, hash navigation, a versioned cache and a downloadable single-file version. Do not copy the repository root to the web root. For rollback revert the bad merge, check the candidate build and let CI redeploy. Confirm the new worker is active by accepting the update when no exam or form is open. If a browser cannot update, export its history before clearing site data.

## Android signing

The original personal app is org.guida.patenteb, version 4.0.0 code 8. Keep its signer separate. This project builds org.guida.patenteb.community, version 5.0.1 code 13. Debug signing keys are disposable. The debug installation is for testing only. An unsigned AAB is not an installer. A lasting signing key must be generated and backed up under the owner's control before the first production release. The original signer is unavailable here.

The draft workflow is disabled unless GUIDA_RELEASE is enabled. Restrict its release environment to reviewed main commits. Protect it with a reviewer. Set COMMUNITY_KEYSTORE_BASE64, COMMUNITY_ALIAS, COMMUNITY_STORE_PASSWORD and COMMUNITY_KEY_PASSWORD as environment secrets and COMMUNITY_CERT_SHA256 as the lowercase expected fingerprint without separators. Never put secrets in issues, logs, PRs or chat. Verify the signed package before publishing the draft and preserve the matching source tag. The standard test workflow uses no release key.

For F-Droid, review the [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/) and the draft in packaging. Resolve source URL, dependency generation, JavaScript bundle rebuild and redistribution evidence before submission. The app can study offline. External video links need non-free network services and require policy review. No F-Droid approval or Play Store registration is implied.

## State recovery

On-device study backup and restore support matching editions. A fresh private checkout can assemble a full personal build from an independently retained matching Android source ZIP. Run `python3 scripts/assemble.py --personal-pack /secure/path/Guida-Android-Source.zip` with the archive outside the checkout, then `bash scripts/build-web.sh`. The pinned input hash is checked before use. Personal builds must never go into CI, preview hosting, public sites, commit history or public releases. The community project ID remains separate even with a local course pack. Use a fresh clone to return to the public build. The private backup includes original personal clients and their historical verification tests.

The full recovery archive contains the previous installers, sources and checksums. The current source snapshot and its Git bundle can restore the Community project without access to any hosting provider. Check `sha256sum -c SHA256SUMS` within an extracted artifact folder before accepting it. Source archives never include production signing material.

### Additional distribution checks

WebKit is included in browser CI alongside Chromium. Run `GUIDA_BROWSER=webkit python tests/browser.py` after installing Playwright WebKit and its system dependencies. Its offline test disconnects the local origin rather than using Playwright's WebKit offline emulation, which can abort even cached navigations and local files. The standalone file is tested with HTTP(S) requests blocked. This is WebKit engine testing, not actual iOS/Safari installation verification. The Android emulator now checks study coaching, scenario persistence, and authenticated crypto in the local WebView.

F-Droid's current [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/) describes public development history (normally at least three months, with exceptions), source/reuse rights and independent build review. The community project is newly public. The updated metadata deliberately remains disabled until eligibility, the public release tag, exact JavaScript rebuilds and reproducibility have been reviewed. Do not equate any test APK with F-Droid acceptance. No proprietary analytics/ad SDKs are required; YouTube is optional external playback.
