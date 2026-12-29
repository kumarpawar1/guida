# Historical 4.1 release verification · 28 December 2026

## Verified in a Linux cloud workspace

| Area | Evidence |
| --- | --- |
| Recovery | Android source matched the saved 4.0.0 ZIP. Signed APK SHA-256 matched the source manifest. Manual Android SDK 36 rebuild matched all 62 non-signature payload files. |
| Community Android | JDK 17, Gradle 8.13 and AGP 8.11.1 compiled the debug APK, unsigned release APK and unsigned release AAB. Debug signature and 16 KiB alignment verified. Compared every packaged asset with its counterpart in both outputs. |
| Native tests | JUnit validates video target inputs. Java test checked 265 chapter URLs and the playlist, each with 16 routing combinations. Lint had 0 errors and 11 warnings including launcher, manifest and string warnings. The pre-33 fallback has one documented method-only suppression because the platform dispatcher is registered on API 33 and above. |
| Shared | 50 Community exercises, 228 registered SVGs, structured data schemas, stable IDs, payment data, references and 19 dependency stages checked. |
| Web | Real headless Chromium at 360 and 1280 CSS pixels on a project subpath. Quiz feedback, navigation, Italian switch, offline document and practice screens, reload, reconnect and desktop service worker update tested. The 54 assets use about 7 MB uncompressed. |
| Personal regression | 7,020 questions, 6,214 terms, 283 lesson sections, 541 figures, 31 lessons and 265 video chapter links. Offline workflow covered all stages, a retake, practice logging, expiry, encryption, erasure, calendar export and a 14-page form. |
| MCP | Eight tests including real stdio and Streamable HTTP clients. Twelve tools, matching keys, chapters, rendered PNGs, teaching cards, mock scoring and Milan lookup. npm audit returned zero known advisories after updating Zod and esbuild. |
| Automation | Workflow syntax checked with actionlint. Local checks cover assembly, Android outputs, schema validation, offline and protocol tests, secret patterns and SBOM generation. These checks do not prove that hosted triggers have run. |

## GitHub-hosted tests

Both jobs passed on a GitHub-hosted Linux runner on [main](https://github.com/kumarpawar1/guida/actions/runs/52368155950) and on the [first release candidate](https://github.com/kumarpawar1/guida/actions/runs/52368160441). The initial main job ran before the Pages switch was enabled, so its deployment was skipped. The [subsequent deployment](https://github.com/kumarpawar1/guida/actions/runs/52368494561) passed. The 54 assets listed in the live worker matched the build byte for byte. A 360-pixel Chromium session opened the published page, answered a quiz question, switched the journey to Italian, reloaded offline and reconnected. The release APK matched the downloaded GitHub asset by SHA-256.

The [first device run that reached the app](https://github.com/kumarpawar1/guida/actions/runs/52370173671) installed the published RC1 on an Android 15 emulator and captured its launch screen. Instrumentation passed study, resume, timed exams and local document storage before a test tried the former personal-only form button. Community opens the official link and has a standard back control. The updated [device workflow](https://github.com/kumarpawar1/guida/actions/workflows/device.yml) uses that control and records pass or failure for each phase. Video intents are intercepted. No actual video or third-party account is opened.

## Still requires external verification

Testing on a physical Android handset and an iOS home screen remains open. Device tests must use an expendable profile. An Android phone with a saved journey is inappropriate for the destructive instrumentation suite. No release key, app store account or external deployment access is embedded. Production signing, handset checks and a live Codespace are separate from CI. A code scan and npm advisory check cannot guarantee security. Web form autofill requires an exact template match. Government action and current training status must be verified with the office. No legal or GDPR certification is asserted.

## 5.0.x follow-up

The 4.1 figures above are preserved for historical reproducibility. The restored 5.0.0 course contains 7,020 official questions and 50 independent exercises. See the [5.0 Pages and build run](https://github.com/kumarpawar1/guida/actions/runs/52526539282), [Android emulator run](https://github.com/kumarpawar1/guida/actions/runs/52526161976) and [independent critique](CRITIQUE.md). The 5.0.1 review gate adds restored-exam integrity and multi-tab storage regression tests. Consult the current CI run for its actual results; a test definition is not a successful hosted run.
