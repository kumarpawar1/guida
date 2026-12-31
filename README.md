# Guida · Patente B

[Open Guida](https://kumarpawar1.github.io/guida/) · [My licence](https://kumarpawar1.github.io/guida/#licence) · [Android test releases](https://github.com/kumarpawar1/guida/releases) · [Edit in browser](https://github.dev/kumarpawar1/guida) · [Open Codespaces](https://codespaces.new/kumarpawar1/guida) · [Builds](https://github.com/kumarpawar1/guida/actions/workflows/verify.yml)

Study driving theory in English and Italian, prepare for a mock exam and plan an independent licence application in Milan. The native Android app uses Java and a restricted, local WebView. The installable web edition, offline HTML and read-only Model Context Protocol server use the same course inputs.

**Community 5.0.1** includes the 7,020 official A/B questions from the list published 30 October 2026, 50 additional practice-only questions, 283 bilingual lesson sections, 6,214 terms, 31 video lessons and the 19-stage Milan licence workflow. Mock exams use official questions and original Ministry illustrations. [Official list and image provenance](docs/COURSE-PROVENANCE.md). The new **Progress → Study coach** uses local concept, mistake, novelty and unaided-answer evidence to recommend practice; **Lessons → Scenarios** provides seven bilingual interactive decisions. Settings offers encrypted manual transfer. Weekly official-source fingerprints are reviewed before rules change. Exam performance never guarantees passing. [5.0 guide](docs/COACH.md).

**Italiano**. Guida Community offre 7.020 quesiti ministeriali, 50 esercizi originali, lezioni bilingui e il percorso per privatisti a Milano. Apri **My licence → IT → Crea percorso**. Le simulazioni utilizzano solo i quesiti ministeriali e le figure originali. I dati restano sul dispositivo. Verifica scadenze, requisiti e tariffe presso l'ufficio competente.

[Phone guide](docs/PHONE.md) · [Architecture](docs/ARCHITECTURE.md) · [Privacy](SECURITY.md) · [Costs](docs/COSTS.md) · [Verification](docs/QA.md) · [Contributing](CONTRIBUTING.md) · [Attribution](NOTICE.md) · [F-Droid readiness](docs/F-DROID.md) · [Independent critique](docs/CRITIQUE.md)

## Browser development

Open the repository in a two-core Codespace using **Code → Codespaces**. The official prebuilt development container starts the Community web preview without downloading Gradle, Android SDK, npm packages or browser engines. Port 4173 serves a private live preview with auto-reload. Use the normal distribution server to test offline installation. Review the [free limits](docs/COSTS.md) before starting a cloud machine.

For the additional clients, run these explicit commands in the **cloud** terminal when needed (not on your phone); do not run concurrent assembly/builds in one checkout:

```sh
bash scripts/bootstrap.sh mcp            # locked dependencies, build and test MCP
bash scripts/bootstrap.sh tests          # optional Python and local Worker test dependencies
bash scripts/bootstrap.sh android-setup  # optional, larger JDK 17 and verified Android/Gradle downloads
bash scripts/bootstrap.sh android        # build and verify Android packages
```

Android GitHub Actions remains the preferred zero-cost build path and does not rely on Codespaces. The development image tracks the official Ubuntu Noble release line; exact CI versions and repository toolchain checks remain in force. If Codespaces is in recovery mode, first save changes to a branch and use **Codespaces: Rebuild Container** from the Command Palette with the updated configuration. The prebuilt image avoids a repository-specific container build before the editor opens.

## Independent build

Clone the project using the HTTPS URL displayed by GitHub under **Code**. Open the root of the checkout. Use Linux x86-64, Python 3.12+, Node 24, npm, JDK 17, Android platform 36, Build Tools 36.0.0, Gradle 8.13 and the Android SDK tools. The cloud bootstrap modes and CI specify these components, and the optional Android setup uses checked archive downloads. There is no Kotlin source or required Kotlin plugin. All following commands run at repository root.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r tests/requirements.txt
npm ci --prefix mcp --ignore-scripts
python3 scripts/assemble.py
bash scripts/build-web.sh
python3 tests/check.py --public
python3 scripts/serve.py
```

Open the [local app](http://127.0.0.1:4173). For web UI development use `python3 scripts/serve.py --watch` instead. Production is a static copy of `web/dist` over HTTPS. See [hosting, signing and rollback](docs/OPERATIONS.md). A fresh assembly replaces generated outputs including the MCP index. Always assemble first.

```sh
bash scripts/test-android.sh
npm run prepare:data --prefix mcp
npm run build --prefix mcp
npm test --prefix mcp
python3 scripts/distribution.py
node mcp/dist/server.cjs --stdio
```

Gradle places APK and App Bundle artifacts under `android/app/build/outputs`. Use the debug APK on a test device. Production signing is a separate protected procedure. The desktop agent package is generated under `out`. [MCP deployment](mcp/README.md) includes loopback HTTP and Docker.

## Where to edit

| Directory | Role |
| --- | --- |
| shared/static, shared/content | Reviewed course inputs, word bank, agent workflow, common UI and scheduling |
| android, web | Java container and platform-specific UI adapters. Android assets and web/dist are generated. |
| mcp | Read-only backend, tool descriptors, tests, client examples and build scripts |
| shared/schemas, tests | Data contracts and integration gates |
| scripts, .devcontainer, .github | Repeatable assembly, cloud setup, CI and release controls |
| docs | Operations, privacy boundary, historical migration notes and sources |

Users may supply a compatible personal archive for a local private build. See [isolation rules](docs/OPERATIONS.md). No private pack or external account is needed to compile Community. The original signed app retains a separate ID and storage.

## Licence

The program is licensed under [AGPL-3.0-or-later](LICENSE). Eligible study material is CC BY-SA 4.0. [Third-party notices and limitations](NOTICE.md) apply. Keep all notices and provide complete corresponding source with distributed builds. The project is supplied without warranty.

## Cloud migration (staging)
See [Cloudflare deployment and operations](docs/CLOUDFLARE.md) and [optional closed encrypted relay](sync/worker/README.md). The canonical source and ordinary GitHub Pages fallback remain independent. Normal builds do not enable the cloud sync pilot. Export and import an encrypted study backup when moving website origins.
