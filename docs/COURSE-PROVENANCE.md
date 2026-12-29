# Official questions and image provenance

Verified 29 December 2026. Guida Community 4.2.0.

## Official source and reuse

[Portale dell'Automobilista – Listati Quiz Patenti](https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti), Italian A/B list updated 30 October 2026. [Published PDF](https://www.ilportaledellautomobilista.it/documents/56611/141747402/Conseguimento%2BA-B%2BItaliano.pdf/b45f5841-3e94-4dad-907b-cef3cab7bc79), 586 pages, SHA-256 `f065e8bc7bf452e62539e23a632d7002602ef67ea2364f4eb056b243570a3868`.

- Italian Digital Administration Code, [Article 52](https://docs.italia.it/italia/piano-triennale-ict/codice-amministrazione-digitale-docs/it/stabile/_rst/capo_V-sezione_I-articolo_52.html), establishes the open-data default for qualifying government publications.
- [AgID open-data guidelines](https://www.agid.gov.it/sites/agid/files/2024-05/lg-open-data_v.1.0_1.pdf), sections 1.2 and 6.1 and requirement 20, explain third-party rights exceptions and the CC BY default for qualifying new government data. Law 633/1941 Article 5 excludes official acts from copyright protection.
- [MIT terms](https://www.mit.gov.it/note-legali) permit reuse of material on the ministry's own website under CC BY 3.0 unless specified otherwise. The exam portal is a separate website; reuse of its public data is based on Article 52 and applicable public-sector rules, with attribution. This review found no reuse restriction in the extracted question-list text. It is not a blanket grant for third-party or unrelated government materials.
- [EU Directive 2019/1024](https://eur-lex.europa.eu/eli/dir/2019/1024/oj/eng) supports commercial and non-commercial public-sector reuse within its scope.
- Upstream [LICENSING.md](https://github.com/pjgrandinetti/patente-b-for-americans/blob/5ed9026127ce31441d0663f7a88fb40526cbdfaf/LICENSING.md) licences authored translations and explanations CC BY-SA 4.0 and code AGPL-3.0-or-later. Keep attribution to Philip J. Grandinetti and PhysyApps. Guida edits are indicated. English translations and explanations are AI assisted and may contain errors. The authoritative questions and correct answers are in the Italian ministerial list.

## Verification method

Extracted question IDs and answers at their PDF table coordinates, associated each image in the image column with the corresponding ID, and independently matched all 7,020 IDs, answers and wording against the recovered bilingual course after normalizing punctuation, case and whitespace. Original PDF wording is used for exam prompts. The per-ID source index records the source page, answer, normalized text SHA-256 and exact embedded image hash. Image extraction excluded ministry header logos. All 3,919 illustrated questions reference the 407 exact distinct embedded images. All 50 earlier Community exercises remain practice-only with their existing IDs. Older exams remain in the history and cannot contribute to official-bank readiness.

## Individual illustration audit

Every earlier image file was assessed individually (541 records). The [audit](../shared/content/figure-audit.json) contains the previous hash, action and evidence. The [shipped source register](../shared/FIGURES.json) records every included file hash and source. [Commons licence evidence](../shared/content/commons-licence-evidence.json) contains the file metadata snapshot. Where the source is valid and the SVG's contents are safe, the credited study drawing is retained. The official image is always used in timed exams. For previous raster artwork without adequate source evidence for redistribution, the exact Ministry image is substituted. For 43 previous enhanced diagrams the upstream raster closely matched the Ministry image under normalized pixel comparison (mean absolute difference at most 0.06 after 48x48 RGB resize); the existing Guida-authored adaptation is retained for study only. No automated similarity score is treated as proof of a study diagram's legal or pedagogical accuracy. Four unverified/unused assets are excluded. The parking disc drawing is excluded because the stated derivative CC BY 3.0 and underlying CC BY-SA 3.0 terms could not be reconciled. The current policy does not grant CC0 over any third-party works.

| Decision | Count |
| --- | ---: |
| Retain licensed study figure | 223 |
| Replace with exact official image | 271 |
| Exact official image plus retained enhanced study diagram | 43 |
| Exclude unverified or unused | 4 |

There are 690 entries in the included figure register, including the official image references and alternative study figures. The same sources are distributed with both clients and the MCP bundle.

## Recheck with a new edition

Run the public validation scripts to verify all IDs, answers, normalized text, per-image hashes and references. For an independent check against this edition of the published PDF, install `tests/audit-requirements.txt` and run `python scripts/audit-official.py /path/to/the/downloaded-ministry.pdf`. The script requires the exact source digest and independently verifies table alignment and image hashes. When the Ministry updates its list, obtain the new PDF from the official page, extract by row coordinates and repeat the independent bilingual and exam-image verification. Any content or image without a reliable source must be replaced or withheld. Keep the existing official IDs where still valid, and preserve the older original exercises.

Guida is independent and unofficial.

On 29 December 2026 the full PDF audit was rerun with patched PyMuPDF 1.26.7, without Pillow. The audit now rejects unrecognized embedded image formats instead of automatically decoding them. All 7,020 IDs, 3,919 illustrated entries and 407 exact distinct embedded images passed; the official bank and figure definitions are unchanged. Keep the PDF hash check before opening any document.
