# Guida for Android

Version 4.0.0 · org.guida.patenteb · Android 9 and later with a current Android System WebView.

This is the Android edition of Guida, the bilingual Italian Patente B learning app. It packages the study interface, local question data and images with an Android activity. No web server or ChatGPT login is needed. The study app requests no Android permissions. YouTube or your browser connects to the internet when you open a video. Guida uses no analytics or account. YouTube handles video requests, playback and any ads.

## Updating Guida

Export a progress backup in the existing app. This 4.0.0 APK has version code 8, the same package name and the same signing certificate as the Guida 3.0.0, 3.0.1 and 3.0.2 installers. Install the update over that app. Keep the existing installation if Android displays a signature mismatch. A separately built copy needs the corresponding signing key. Existing study mode preferences carry over. Select **Guided** on the Practice screen to enable the new mode.

## My licence · La mia patente

Tap **My licence → Set up my route**. Switch between EN and IT within this section. See [bilingual release notes](CHANGELOG.md), [Milan scope, official sources and maintenance](regulations/GUIDE.md) and [test evidence](VERIFICATION.md).

Study backup and licence storage are separate. Guida opens official services in other apps. You decide what to submit, pay or book and what to save in your calendar. No authority receives your records through Guida.

| My licence | Documenti |
| --- | --- |
| ![New route](tests/evidence/journey-home.png) | ![Italian documents](tests/evidence/journey-documents.png) |

## Guida 3.0 visual lessons

Open **Lessons → Road theory**. The first six tiles jump into the course. Pick **Road anatomy** to locate the carriageway, lane, shoulder, central reservation and pavement. Select a letter or word, then use the speaker to hear the Italian term. Device or browser speech support is required for audio.

Every theory section has an interactive visual. The course uses 245 arrangements across 283 sections. Some reuse the same picture to explain a different point. Technical diagrams explain physical relationships. Smaller picture groups help distinguish signs, equipment and abstract terms. The original figures, text, video links and question IDs remain available.

- **Play** runs one example. Pause, drag the slider or choose a stage to inspect a manoeuvre. These are schematic views, with simplified paths and sight lines. They do not model vehicle-specific steering geometry.
- **Stopping distance** lets you change speed, reaction time and deceleration. With speed v in metres per second, reaction time t in seconds and positive deceleration magnitude a, the two illustrated distances in metres are v × t and v² / (2a). The chart fits the sum to its width and rounds displayed numbers independently. This is a level-road teaching model. It cannot determine a safe gap in real traffic.
- **Test me** hides the labels and asks you to identify a part or recognise a stage. **Study** returns to the illustration. The quick check tracks first tries for the current exercise only. It never writes to the exam results, marks a lesson read or changes review scheduling.
- **Practice topic** opens questions for the topic. The YouTube card immediately below the illustration opens the related chapter. All drawings work offline. Video playback requires a connection.

The compact diagrams use original vector code plus the existing local figure catalogue. Their section keys follow the existing sequence of topics and headings. After changing that sequence review the mapping in **atlas-data.js**. The diagram renderer is in **atlas-art.js** and the controls are in **atlas.js**. The automated test checks all three language modes, transitions, quiz retries, the distance model, exam isolation and coverage.

### Reference notes

The explanatory labels supplement the supplied Italian and English course. Consult current official guidance and your instructor for road use. Useful references include [road terminology](https://www.aci.it/fileadmin/cds/art-3.php), [priority](https://www.aci.it/fileadmin/cds/art-145.php), [passing](https://www.aci.it/fileadmin/cds/art-148.php), [following distance](https://www.aci.it/fileadmin/cds/art-149.php), [manoeuvres](https://www.aci.it/fileadmin/cds/art-154.php), [stopping and parking](https://www.aci.it/fileadmin/cds/art-157.php), [restraints](https://www.aci.it/fileadmin/cds/art-172.php), [road markings](https://www.aci.it/fileadmin/cds/art-40.php) and [AREU emergency calls](https://www.areu.lombardia.it/it/web/home/f.a.q.-112).


## Video lessons

Open **Lessons → Videos** to browse the [Patente B Teoria Bilingue playlist](https://www.youtube.com/playlist?list=PLeElMBPRBhOA). The catalogue contains 31 lessons and 265 chapter links. Search by lesson number or a word in either language, such as *corsie* or *lanes*. In a written section, use the YouTube card. After answering a practice question, select **Watch video**. Timed exams have no videos.

Look for the **Guida 4.0.0** badge and the two choices under **Open videos in**. Choose **YouTube** to play the lesson in the YouTube app or **Browser** to open the YouTube watch page in a web browser. A browser that supports Custom Tabs can keep it one Back press away from the study screen. Playback, captions and full screen are controlled by the app that opens the lesson.

Guida starts with YouTube after an upgrade, even if an earlier version used the built-in player. If YouTube is unavailable, Guida tries a browser. Use Back or switch to Guida to see the selected chapter and the two playback buttons. For audio without a picture, try the other button at the same timestamp. If neither app can open the link, press and hold the displayed URL to copy it.

Guida remembers the last chapter you selected in each lesson. Mark a whole video watched with **Mark watched** or tap **Watched** to undo it. These choices and your preferred player are stored with your progress. Playback position, YouTube history and viewing time are separate. Selecting a video never scores a question or marks a reading complete.

**Practice lesson** starts questions associated with that video. Close the chapter list to return to the previous screen without starting a new round.

Chapter suggestions use the supplied descriptions, section topics and question figures. They can cover a broader subject than one statement. The videos belong to the uploader and stream through YouTube when selected. The local catalogue captures the playlist at release time. New uploads appear first through **YouTube playlist**.

## Install and start

1. Download the **Guida 4.0.0** APK on the phone and open the file in Downloads. Android handles installation. Use an installer you trust and follow its on-screen instructions. This is a privately signed build outside the Play Store.
2. Open **Guida · Patente B**. Tap an Italian phrase to get help or tap the speaker button to hear it. Use Vero for true and Falso for false. The first round has ten questions. Change the round size, topic or review set under Mixed topics.
3. Choose Guided for gradual removal of English support, or select Bilingual, Italian first or Italian only. Open Vocabulary → Start a drill for listening, writing, meaning and gap exercises. In Italian only, English appears after the answer. Save words with +, then use Vocabulary → Saved → Flashcards.
4. To transfer progress, export from the previous Guida app using its settings gear. In the Android app, go to the gear → Import, pick that JSON file and check the counts before tapping Replace progress. Export the existing Android data first if you need both histories. The Android and web editions do not sync automatically.
5. The speaker uses an offline Italian voice supplied by the device’s text-to-speech engine. In Android settings, search for text-to-speech, select the preferred engine's settings and install Italian voice data. Voice availability and quality vary by engine.

### What Android adds

- The app works offline, including sign lookup, lessons, timed tests and progress. External reference links open in your browser and need a connection. Local licensing notices remain available offline.
- The system document picker lets you select a backup location. You can also import matching question attempts from an upstream version 3 .patente file. Keep backups private because they contain study history. Guida does not upload them.
- Back closes study dialogs and returns from lessons or decks. At the main screen it backgrounds the app. A timed exam continues in the background. The screen stays awake during an active mock exam while Guida is in front.
- Long-press the launcher icon for shortcuts to lessons, saved words and mock exams where supported.
- The app keeps progress in its private Android storage. Uninstalling or clearing app data removes that copy. Export before uninstalling or switching phones. The last 40 mock exams are retained.

### Study content and limitations

7,020 study statements across 25 topics include 3,919 illustrated statements. The paired lessons, 6,214 vocabulary entries and 105 practical prompts are based on PhysyApps. See [STUDY-NOTES.md](STUDY-NOTES.md) for learning guidance and source provenance. The September 2026 Ministry list is a fixed snapshot. Future changes require a data update. AI-assisted explanations and translations are unofficial. Check disputed rules with the Ministry or your instructor.

## Viewing figures

Tap a figure to enlarge it. Pinch or use the plus and minus buttons to zoom up to 6×. Drag to move around, or use the arrow keys. Double-tap to zoom in or return to the full view. Tap the percentage to reset.

**Study diagram** shows a scalable adaptation. Use **Original** to compare its markings and labels with the supplied image. Select **Settings → Practice figures → Original** to keep the sources on by default. The redraws are study aids and may differ in detail. Timed exams always use original figures on a white background. **Sign background → Plain** also removes scenery from practice. Paired lesson illustrations offer Italian and English in the viewer.

## Project

- **app/src/main/java/org/guida/patenteb/MainActivity.java** handles launcher actions, window insets, Back, app storage, Android TTS, the document picker and the embedded local origin.
- **app/src/main/assets/** contains the study interface and all data. android.js connects the Android controls to that interface. core.js handles the study state. tutor.js, phrases.js and drill.js hold the guided course and adaptive practice. See STUDY-NOTES.md for the model, limitations and research references. base.js contains the adapted upstream portions. Edit the HTML, CSS and JavaScript in place.
- **app/src/main/res/** contains the adaptive icon, theme and shortcuts.
- **tests/** contains study regression checks, package checks and a separate test-only instrumentation class. The test runner is excluded from the installed app.
- **scripts/prepare.py** optionally re-imports the pinned bank, notes, figures and reusable upstream code. Normal builds already have all assets.

The single study WebView accepts the packaged origin, blocks network loads and disallows file and content URL access. The versioned asset path and no-store header prevent stale scripts from activating an earlier player. The Android bridge receives lesson and chapter numbers. VideoLinks checks them against data/videos.json and LessonTarget creates a timestamped public watch URL. The YouTube route targets the official application first. Browser mode resolves a generic web handler locally and targets that browser explicitly, with a chooser if needed. No web player, streaming surface or YouTube code runs in the study view. Only the public link leaves Guida. Imported backups are validated as JSON before replacement.

## Build the app

The figure bundle is generated locally from the unchanged originals, the drawing instructions in scripts/junctions.cjs, scripts/markings.cjs and scripts/signs.cjs, and the editable paths in scripts/symbols.json. Run the artwork generator after any figure changes. The visual test checks the generated bundle against all 541 source names, both image modes, paired lessons and timed exams. Verify changes in the viewer alongside each original before distributing them.

    node scripts/artwork.cjs

Open the extracted project in Android Studio with JDK 17 or 21, Gradle 8.13, Android SDK Platform 36 and Build Tools 36.0.0. Sync the project and run the app module. From a shell with Gradle 8.13 installed, run the following command at the project root.

    gradle :app:assembleDebug

The delivered release was built directly with the SDK using the script below. This route needs Linux, Bash, zip, Java with the jdk.compiler module and the two Android SDK packages listed above. It needs no Gradle or Maven downloads once the SDK is installed.

    export ANDROID_HOME="$HOME/Android/Sdk"
    bash scripts/build.sh

The unsigned APK appears in build/manual. To sign your own build, supply GUIDA_KEYSTORE and GUIDA_PASSWORD_FILE as paths to your private keystore and a text file containing its password. Use GUIDA_ALIAS if the key alias differs from guida. Keep the key and password outside the project. This script uses the same password for the key and store.

    export GUIDA_KEYSTORE="$HOME/.signing/guida.p12"
    export GUIDA_PASSWORD_FILE="$HOME/.signing/guida.pass"
    bash scripts/build.sh
    python3 tests/verify-apk.py

The result is build/manual/Guida.apk. The original private signing key is excluded from the source. Android requires the same signing identity for an in-place update. Export progress before changing signatures, uninstalling or clearing data. If building a separate install, update the application ID, manifest references and shortcut targets together.

## Run checks

For browser, migration, PDF, MCP and upgrade test setup see [VERIFICATION.md](VERIFICATION.md).

    node tests/licence.cjs
    python3 tests/verify-journey.py

    node tests/test.cjs
    node tests/bilingual.cjs
    node tests/bridge.cjs
    node tests/videos.cjs
    node tests/player.cjs
    node tests/atlas.cjs
    node scripts/visuals.cjs
    python3 tests/verify-apk.py build/manual/Guida.apk

The first command uses Node 20 or later and exercises the local data, simulated exams, answer keys, review schedule and state restoration. The bilingual test exercises the guided study path and adaptive memory transitions. The bridge test uses a mock Android interface for backup handling and app navigation. The video test checks chapter metadata, section and quiz mappings, deep links, preferences and exam isolation. The player test uses the JDK to exercise all native links with simulated Android handlers, including the browser-only path. It checks for remnants of the retired renderer. The optional node tests/player-ui.cjs test uses Playwright and Chromium to verify phone layouts and interactions against local assets. Set CHROMIUM to the browser executable if needed. The package check uses the SDK and Python 3 to verify signature, alignment, manifest, question counts, illustrations and packaged bytes.

For more coverage, build your own signed app and test APK with the same signing environment. Use a disposable Android emulator with no existing Guida history. These tests create sample answers in the installed app. Set ANDROID_SERIAL to that emulator and run the following from the project root.

    bash scripts/build-tests.sh
    adb install build/manual/Guida.apk
    adb install build/manual/Guida-tests.apk
    adb shell am instrument -w -e phase fresh org.guida.patenteb.tests/.GuidaSmoke
    adb shell am instrument -w -e phase restore org.guida.patenteb.tests/.GuidaSmoke
    adb shell am instrument -w -e phase exam org.guida.patenteb.tests/.GuidaSmoke

Run the three phases in that order, within the 20-minute exam window. Each phase should print PASS. These checks cover app launch, the packaged bank, practice, a bookmark, a linked lesson, Back handling, progress across process restarts and a resumed exam. Real voice playback and device-specific document providers require a compatible physical device or configured emulator.

The optional **videos** instrumentation test captures outgoing Android intents and checks their package, timestamps, chapter selection and Back. It blocks the external launch and can run offline. Run it from a fresh study screen with no ongoing timed exam.

    adb shell am instrument -w -e phase visuals org.guida.patenteb.tests/.GuidaSmoke
    adb shell am instrument -w -e phase videos org.guida.patenteb.tests/.GuidaSmoke

## Distribution

Code is AGPL-3.0-or-later. See LICENSE. Provide the full matching source with distributed builds. Study adaptations use CC BY-SA 4.0. Original attribution, Ministry material, individual image terms, fonts and icon notices are preserved under app/src/main/assets/legal and app/src/main/assets/assets/OFL.txt.
