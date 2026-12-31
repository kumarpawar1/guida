# Maintain Guida from an Android phone

[Study online](https://kumarpawar1.github.io/guida/) · [Releases](https://github.com/kumarpawar1/guida/releases) · [Review changes](https://github.com/kumarpawar1/guida/pulls) · [Trigger a build](https://github.com/kumarpawar1/guida/actions/workflows/verify.yml) · [Free browser editor](https://github.dev/kumarpawar1/guida) · [Cloud IDE setup](https://codespaces.new/kumarpawar1/guida)

## Learn and test

1. Open the deployed Community URL in Chrome. Wait for **Ready offline** at the bottom. Open the browser menu and tap **Install app** or **Add to Home screen**. On iOS use Safari → Share → Add to Home Screen. Reopen offline and try a question. Video streaming and official websites need a connection.
2. Open **My licence → Set up my route**. Select **IT** for Italian. Select **Save in this browser** only on your own device. Use **Documents** to check requirements and save the kit. Use **Data & privacy** to remove a saved plan.
3. For the native build use the Community debug APK only for testing. Check the source and verify the checksum where possible. If Android asks, allow installs from that download source only for the installation, then disable it. Keep the existing Guida app installed. A later debug build can have a different key. Back up test progress before replacing it.

## Maintain the public repository

1. Open GitHub in the browser. Enable **Desktop site** if a control is hidden. For a small translation, open a file, tap the pencil, edit it and choose **Commit changes → Create a new branch**.
2. For a larger change, open **Code → Codespaces**, choose a two-core machine and check the account's free usage first. Open port 4173 privately under **Ports**. The first setup builds the private web preview without downloading the Android SDK or npm packages. Use GitHub Actions for Android builds, or ask your coding assistant to run the optional Android setup in the Codespace. If recovery mode appears, preserve any uncommitted changes and use **Codespaces: Rebuild Container** with the corrected configuration. See the [browser development section](../README.md#browser-development).
3. Ask a connected coding assistant to read AGENTS.md, make the change on a branch, run the checks and open a PR. Review **Files changed** and **Checks**. Do not approve new secrets, removed notices or private content.
4. Use **Actions → Check and build Guida → Run workflow** on the branch. Open the run and its **Artifacts**. Extract android-test with your phone’s file manager. Use the debug APK. For an offline web review, extract the preview download and the Guida.zip inside it, then open Guida.html. A linked Pages preview can be opened directly when available.
5. To run Android device checks, open [Test on Android emulator](https://github.com/kumarpawar1/guida/actions/workflows/device.yml) and tap **Run workflow**. The emulator tests use a fresh profile on GitHub. Under **Artifacts** you can download the synthetic startup screenshot.
6. Merge a passing PR. When GitHub Pages and the repository variable are enabled, main deploys automatically. Confirm the green deployment and test the public address. To roll back, revert the merge on GitHub and merge the revert after checks.
7. Stop the Codespace using **Codespaces → … → Stop**. Delete an unused space after pushing changes. Keep build artifacts and local personal backups out of Git.
8. For release builds, the owner must have established the durable Community signing identity. Select the reviewed tag in the signed release workflow. Inspect the draft, its source archive, signature and checksums before publishing. Without a configured signing identity use only the test builds.
