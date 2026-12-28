# Guida · Patente B

Study Italy's category B theory in English and Italian. Guida is an independent adaptation of [Patente B for Americans by Philip J. Grandinetti / PhysyApps](https://github.com/pjgrandinetti/patente-b-for-americans/tree/5ed9026127ce31441d0663f7a88fb40526cbdfaf), dated 26 December 2026. The underlying exam picker, terminology map, lesson alignment, practical prompts and study content come from that project. Guida adds a new interface, verified question selection, learning schedule, targeted review and a portable offline edition.

## Guida Web 4.0.0 · 28 December 2026

Open **My licence → Set up my route** for the bilingual private candidate journey. In Italian, choose **IT → Crea percorso**. The main web address opens study as usual. Add **#licence** to open the dashboard directly. The offline download includes the same journey, form and guide.

See the [English and Italian instructions](regulations/WEB.md) and [public source register](regulations/SOURCES.md). Existing practice, exam and video progress still use the same local study store. Licence saving is optional, separate and local. Use the same browser profile and address to resume it. Study exports exclude licence data.

## Start studying

Extract the entire ZIP. Open **Guida.html** in a browser with JavaScript enabled. The question bank, font, signs, lessons, answers and translations are embedded. The hosted app is generally easier to use on a phone. Pronunciation uses the browser's speech engine. Install an Italian device voice for offline audio. Your browser may use a network speech service depending on device configuration.

1. Begin in **Guided**. On a fresh install this is the default. Tap an underlined phrase to see its meaning. Use the plus button to put it in Vocabulary → Saved. Tap a sign to enlarge it.
2. Select Vero or Falso. Read the explanations and use Compare wording when available. It shows an opposite answer for the same figure or study card. Highlights identify words absent in the other sentence.
3. Switch to **Italian first** for optional hints, then **Italian only** to keep English hidden until you answer. If English was visible earlier in the question, that attempt still counts as assisted. Practice → Mixed topics lets you choose 5, 10, 20 or 30 questions and select a topic or review set.
4. **Lessons** includes paired theory notes, an exam grammar guide, a number reference and 105 practical prompts. Search **Vocabulary → Find questions** by question number or text in either language.
5. The Italian mock exam runs for 20 minutes from the instant it starts. Press V or F to answer and use the arrows to navigate. Up to 3 errors out of 30 pass. Blanks count as errors but add no daily activity. The balanced practice mix covers 25 topics plus 5 safety topics. This selection approximates a test. It does not predict the Ministry's exact distribution. [Ministry circular 38460](https://www.mit.gov.it/nfsmitgov/files/media/normativa/2021-12/circolare_protocollo_%2038460_del_14-12-2021.pdf)
6. **Progress** tracks answered questions, accuracy with no English help, active days and the last 40 mock exams. Misses and guesses are due in 10 minutes. Correct reviews use adaptive intervals. Two consecutive unassisted, unguessed correct answers clear the mistake list. A language gap flags a missed unaided attempt after an assisted success. A practice round has a fixed order once started. Start a new round to pick up newly due reviews.

## Your progress

Guida stores progress in localStorage. Each browser, device and offline file location can have separate storage. Use Settings → Export and Import to move a Guida JSON backup. Make a backup before moving the file or clearing site data. Some file viewers and private windows restrict storage. Keep one active tab. A compatible upstream version 3 .patente import transfers per-question attempts from the highest level tried for each matching question. Other settings, old tests and bookmarks in upstream backups are omitted. No account sync or PHP endpoints are included.

## Viewing figures

Tap a figure to enlarge it. Pinch or use the plus and minus buttons to zoom up to 6×. Drag to move around, or use the arrow keys. Double-tap to zoom in or return to the full view. Tap the percentage to reset.

**Study diagram** shows a scalable adaptation. Use **Original** to compare its markings and labels with the supplied image. Select **Settings → Practice figures → Original** to keep the sources on by default. The redraws are study aids and may differ in detail. Timed exams always use original figures on a white background. **Sign background → Plain** also removes scenery from practice. Paired lesson illustrations offer Italian and English in the viewer.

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

The chapter list lets you change topic. **CC** requests English or Italian captions when available. Changing it reloads the selected chapter. **Auto** leaves the choice to YouTube. Use **YouTube** to open the same timestamp directly if the embedded player is unavailable or the service asks you to sign in.

Guida remembers the last chapter you selected in each lesson. Mark a whole video watched with **Mark watched** or tap **Watched** to undo it. These choices and the caption preference are stored with your progress. Playback position, YouTube history and viewing time are separate. Selecting a video never scores a question or marks a reading complete.

**Practice lesson** starts questions associated with that video. Close the player to return to the previous screen without starting a new round.

Chapter suggestions use the supplied descriptions, section topics and question figures. They can cover a broader subject than one statement. The videos belong to the uploader and stream through YouTube when selected. The local catalogue captures the playlist at release time. New uploads appear first through **YouTube playlist**.

Opening the standalone Guida.html from disk uses timestamped links on YouTube. The hosted version includes the player. The catalogue, text and quizzes remain available offline.

## Guida 2.2 study guide

### A short session

1. In Practice choose **Guided**. Read the Italian aloud before looking at the translation. Find the subject, the main verb and any restriction such as *non*, *solo se* or *sempre*. If you cannot justify your choice, mark **I’m guessing** before you answer.
2. Answer the road question. Check the explanation in both languages. On a longer answer, expand **Why it’s true** or **Why it’s false**. If you guessed or missed, tag the reason. **Italian wording** starts a list of phrases to practise. **Driving rule** links to the related lesson. **Misread it** keeps the question in review.
3. Tap **Practice these words** or use **Vocabulary → Start a drill**. The recommended set starts with due words and terms from tagged questions. Learn similar phrases together, such as *può* (may) and *deve* (must). Replace one in a sentence and explain how the meaning changes. Neither word predicts whether the statement is true.
4. Try to write the target Italian wording before using a hint. In listening exercises, play the normal or slow version. If a voice is unavailable, choose **Use English instead** to turn that item into a writing exercise. Accents matter. The checker accepts capitalization differences, apostrophe variants and final punctuation. Other valid translations can differ from the expected wording. The result measures recall of this specific phrase.
5. After a drill begun from Vocabulary, use **New round in context** when available to try unseen statements with a practised term. For a drill launched from a theory question, return to that question. Use **Save & return** to pause a drill. Vocabulary can resume it after restart. Starting a new drill replaces any unfinished drill without undoing completed answers.
6. In **Progress**, compare independent question accuracy and first-try word recall. If listening is much harder than reading, choose Listen in the drill picker. If the language is clear but the rule is unclear, practise the tagged driving rules.

### How Guida chooses support and reviews

- Guided starts with both languages on unfamiliar topics. After a supported success, the next attempt on the same question starts in Italian with optional English. After an independent success, Guida hides word links and translation until you ask for help or answer. New questions on a familiar topic can also start with less support. Bilingual, Italian first and Italian only remain available at any time. Timed tests stay in Italian.
- A translation that has already appeared counts as help, even if you hide it. Overall accuracy includes guesses. Independent accuracy excludes marked guesses and assisted attempts. A question counts as learned after two consecutive correct, independent answers. These numbers reflect your study history and cannot certify exam readiness.
- Words and questions each have their own memory state. The embedded [FSRS-7 model](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-7) runs on the device with default weights and a 0.90 scheduling target. This is a model setting, not a measured retention rate. The app maps a miss, skipped drill or marked guess to Again, a supported success to Hard and an independent success to Good. A miss or guess is due in ten minutes, a supported success within one day, and the maximum interval is 120 days. A new round picks up due work. The current question order stays fixed.
- Mixed drills normally use up to five terms. For previously practised terms they shift from recognition to sentence completion, writing and listening as you succeed. Missed terms return for an extra attempt when space permits. A failed retry can bring the next review forward. Only the first attempt at each term in that drill contributes to the recall score. Classic self-rated flashcards update due dates separately from the drill score.
- Example sentences and gaps use Italian statements keyed VERO, with the associated figure when present. A missing suitable example turns a gap into writing. The example filter cannot resolve every possible contextual meaning. Translations, explanations and bilingual teaching notes are unofficial. Check ambiguous points with an instructor.

### Existing progress

The same version-1 JSON container accepts older Guida exports. Existing preferences, due dates, attempted questions, saved words, bookmarks, lessons, round and mock history are retained. The app starts a new memory state the next time a legacy item is attempted. If older counters cannot establish a streak of independent responses, the learned count is conservative. Old answer counts stay intact. Updated backups include drill results and may lose those fields if re-exported by an older app. Export before updating or transferring data. Import replaces the current history. Android and web histories are separate.

### Evidence and limits

- [Kim & Webb, The Effects of Spaced Practice on Second Language Learning](https://doi.org/10.1111/lang.12479) synthesizes evidence for spacing practice across time.
- [Yanagisawa, Webb & Uchihara, How Do Different Forms of Glossing Contribute to L2 Vocabulary Learning From Reading?](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/how-do-different-forms-of-glossing-contribute-to-l2-vocabulary-learning-from-reading/38124150D59DF3039EE1FF5AE88FE922) informed the use of optional meanings alongside Italian.
- [The Effects of Receptive and Productive Word Retrieval Practice on Second Language Vocabulary Learning](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article/-char/en) is a small controlled study that distinguishes recalling a meaning from producing a word form. Guida gives you both tasks.
- The specific progression, contrast pairs, review caps and grading thresholds are product choices. Guida has been software tested. Its impact on exam results has not been evaluated in a learner trial.


## What was checked

The [Ministry list index](https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti) links the [September 2026 Italian A/B PDF](https://www.ilportaledellautomobilista.it/documents/56611/57319/210926_Conseguimento%2BA-B%2Bitaliano.pdf/07091bb8-a16b-4fa1-b921-4fd21fa5b650). All 7,020 statement IDs and answer keys matched. Five Italian strings were restored to the PDF extraction. Among 7,147 source statements, 41 were marked retired and 86 further IDs were absent from this edition. See dist/data/audit.json. The 3,919 illustrated statements use the upstream figure mappings. The scenic backdrop in practice is decorative. Use the enlarge control for the isolated figure. The PDF comparison covered text and answer keys. It did not validate the illustrations or learning notes. English translations and explanations include AI-assisted content. Confirm ambiguous points and later changes with the Ministry or your instructor.

## Development

The HTML, CSS, JS and JSON in dist are editable source. No package install is required. Serve dist as a static directory to run the web edition. Use Node 20 or newer to run the included regression checks. Python 3 builds the offline HTML and source download from the web edition.

The figure bundle is generated locally from the unchanged originals, the drawing instructions in scripts/junctions.cjs, scripts/markings.cjs and scripts/signs.cjs, and the editable paths in scripts/symbols.json. Run the artwork generator after any figure changes. The visual test checks the generated bundle against all 541 source names, both image modes, paired lessons and timed exams. Verify changes in the viewer alongside each original before distributing them.

    node scripts/artwork.cjs
    node scripts/visuals.cjs
    node scripts/test.cjs
    node scripts/bilingual.cjs
    node scripts/videos.cjs
    node scripts/atlas.cjs
    python3 scripts/package.py

The last command regenerates dist/Guida.zip. It skips the archive itself. To re-import the bank and the adapted JavaScript excerpts, obtain the source commit linked above, the matching Ministry PDF and Poppler's pdftotext, then run the following from the project root.

    python3 scripts/prepare.py /path/to/source /path/to/ministry.pdf

This import is pinned to one source layout and one PDF checksum. Review new versions before changing the extraction ranges or expected totals. The web edition and scripts are distributed together. Hosting metadata and account configuration are excluded.

## Review engine and tests

The app includes the compiled scheduler in memory.js. No installation or network service is needed to run it. The source entry point is scripts/memory-entry.mjs. To regenerate it with npm and an internet connection, run `bash scripts/rebuild-memory.sh`. It uses [ts-fsrs 6.0.1](https://github.com/open-spaced-repetition/ts-fsrs), SRS Kit 1.0.1 and esbuild 0.25.12. The libraries are distributed under MIT and BSD-3-Clause respectively. Their notices are included as FSRS.txt and SRS-kit.txt under legal.

The bilingual tests exercise all 50 paired terms, the text and answer key of each selected occurrence, accent handling, pauses, skipped and assisted attempts, recovery after a lapse, task progression, imports and isolation of timed mocks. Run these checks again when changing the bank or review policies.

## Attribution and reuse

- Source code © 2026 PhysyApps and Guida contributors. AGPL-3.0-or-later with no warranty. See LICENSE. Keep corresponding source available to network users.
- Original and adapted study content by PhysyApps and Guida contributors is [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original explanations and translations were paired with the selected Ministry questions. The lesson reader pairs paragraphs and omits unmatched US comparisons. The scenic illustration was created for this adaptation.
- Official Italian questions, keys and Ministry images retain their original status. Wikimedia figures retain their original individual terms. See dist/legal/Licensing.txt and dist/legal/Image-credits.txt.
- DM Sans variable Latin by the DM Sans project authors, SIL Open Font License 1.1. See dist/assets/OFL.txt. Icons adapted from Lucide 0.468.0, see dist/legal/Lucide.txt.

