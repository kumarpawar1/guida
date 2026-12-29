# F-Droid readiness: review candidate, not an accepted listing

As of 29 December 2026 the public Guida repository is newly established. F-Droid's [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/) normally asks for at least three months of active public development, with documented exceptions. Do not claim acceptance or submit a disabled draft as if it has passed independent review. An exception requires the reviewers' agreement and evidence, not an invented user count.

## Ready for review

- Fresh package ID `org.guida.patenteb.community`; the personal edition is distinct. The Android app includes native speech, local file import/export, Android Keystore-protected licence data and external link routing. It is not simply an online-site wrapper.
- AGPL source and third-party notices, per-image decisions, official bank provenance and documented limitations. The app does not request the Android INTERNET permission; videos and official links are optional external intents. F-Droid reviewers decide whether any anti-feature declaration is appropriate.
- English and Italian store metadata, actual Guida icon, version-code-specific change notes in `fastlane/metadata/android`. See the [listing format](https://f-droid.org/docs/All_About_Descriptions_Graphics_and_Screenshots/).
- Recovered scheduler build entry and pinned package lock, plus the reconstructed PDF library build entry. Both bundles have separately reproduced their exact shipped SHA-256. `bash packaging/vendor/verify-bundles.sh` verifies the original bytes and applicable scheduler notices; CI rejects mismatches. `python tests/listing.py` checks listing limits and native version alignment.
- Draft [build metadata](../packaging/fdroid/org.guida.patenteb.community.yml.example) for an eventual `v5.0.1` stable tag (not created by this change). Actual Gradle build has succeeded; local unsigned APK reproducibility and hosted APK identity were verified in the 5.0 RC. The CI AAB differs from the local AAB only in dependency repository metadata; do not claim cross-environment AAB bit identity.

## Independent gates still open

- Public history/eligibility and final stable source tag, F-Droid source scanner, build server and review of quiz/image redistribution terms and JS dependency source availability. The notice register is evidence, not regulator or F-Droid approval.
- Decide whether F-Droid signs with its own separate key or uses a reproducible developer-signed build path. A standard F-Droid-signed APK cannot update an independently signed APK with the same package ID. Export a study backup before moving between channels. A production signing identity must be under the owner's control.
- Add actual synthetic screenshots from the current Android build, not a mock-up or a personal screen. Optional video playback and iOS hardware testing are outside the F-Droid build.

During the public history period, keep maintaining public issues, releases, verified dependencies and changes. When the preconditions hold, follow the [submission instructions](https://f-droid.org/docs/Submitting_to_F-Droid/) and supply the reviewed stable tag with the metadata. Until then use GitHub test releases; no paid Play Store registration is necessary.
