# SPDX-License-Identifier: AGPL-3.0-or-later
"""Fail-closed, static-only PR artifact staging. Never creates Cloudflare resources."""
from pathlib import Path, PurePosixPath
from datetime import datetime, timezone
from hashlib import sha256
import argparse, io, json, os, re, stat, subprocess, urllib.request, zipfile

REPO = "kumarpawar1/guida"
PROJECT = "guida-migration-preview"
ROOT = Path(__file__).resolve().parents[2]
FILES = frozenset("""
.nojekyll
404.html Guida.zip _headers app.js
assets/OFL.txt assets/dm-sans.woff2 assets/guida.svg assets/icon-192.png assets/icon-512.png assets/lake.webp assets/maskable.png assets/maskable.svg
atlas-art.js atlas-data.js atlas.css atlas.js backup.js base.js coach-core.js coach.js core.js
data/audit.json data/bank.json data/edition.json data/figures.json data/journey.json data/study.json data/videos.json data/words.json
drill.js flow.js gallery.js icons.js index.html journey-browser.js journey-pdf.js journey.css journey.js learn.js
legal/AGPL.txt legal/FSRS.txt legal/Figure-provenance.json legal/Image-credits.txt legal/Licensing.txt legal/Lucide.txt legal/Official-source.json legal/SRS-kit.txt legal/pdf-lib.txt
manifest.webmanifest memory.js pdf-lib.js phrases.js plates.js practice.js pwa.js scenarios.js study-storage.js styles.css sw.js
sync-client.js sync-config.js sync-preview.js tutor.js ui.js video-links.js videos.css videos.js
""".split())
MAX_FILE = 25 * 1024**2
MAX_TOTAL = 100 * 1024**2  # conservative for current ~40 MB build
def require(ok, message):
    if not ok:
        raise SystemExit(message)

def gh(path, raw=False):
    data = subprocess.check_output(["gh", "api", path])
    return data if raw else json.loads(data)

def validate_archive(blob, digest, output):
    require(sha256(blob).hexdigest() == digest, "GitHub artifact SHA-256 mismatch")
    with zipfile.ZipFile(io.BytesIO(blob)) as archive:
        entries = [item for item in archive.infolist() if not item.is_dir()]
        dirs = {item.filename.rstrip("/") for item in archive.infolist() if item.is_dir()}
        require(dirs <= {"assets", "data", "legal"}, "Unexpected archive directory")
        names = {i.filename for i in entries}
        require(len(entries) == len(names) and names in (FILES, FILES - {".nojekyll"}),
                "Unexpected, missing or duplicate static artifact files")
        require(sum(i.file_size for i in entries) <= MAX_TOTAL, "Artifact exceeds conservative total-size ceiling")
        for entry in entries:
            mode = (entry.external_attr >> 16) & 0xFFFF
            require(not stat.S_ISLNK(mode) and entry.file_size <= MAX_FILE,
                    "Unexpected symlink or asset above Pages limit")
        require(archive.testzip() is None, "Artifact ZIP CRC check failed")
        require(json.loads(archive.read("data/edition.json")).get("edition") == "community",
                "Refusing non-Community edition")
        require(b"endpoint:''" in archive.read("sync-config.js"), "Refusing any enabled sync artifact")
        require(b"connect-src 'self';" in archive.read("_headers"), "Refusing expanded preview CSP")
        # CI produces this existing public offline/source archive. Check integrity
        # and fail closed for personal build/recovery packs or obvious secrets.
        with zipfile.ZipFile(io.BytesIO(archive.read("Guida.zip"))) as offline:
            members = [item for item in offline.infolist() if not item.is_dir()]
            require(sum(item.file_size for item in members) <= 250 * 1024**2,
                    "Unexpected oversized offline ZIP")
            require({"Guida.html", "source/NOTICE.md", "source/LICENSE"} <= {item.filename for item in members},
                    "Public offline/source archive is incomplete")
            for item in members:
                path = PurePosixPath(item.filename)
                mode = (item.external_attr >> 16) & 0xFFFF
                require(not path.is_absolute() and ".." not in path.parts and not stat.S_ISLNK(mode) and
                        not any(part.lower() == "private" or part.lower().startswith(".env") for part in path.parts) and
                        path.suffix.lower() not in {".keystore", ".jks", ".pem", ".key", ".sqlite", ".db", ".apk", ".aab", ".zip"},
                        "Unexpected private, executable installer or archive material in public offline package")
            require(offline.testzip() is None, "Offline/source ZIP CRC check failed")
        output.mkdir(parents=True, exist_ok=False)
        for entry in entries:
            dest = output / PurePosixPath(entry.filename)
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(archive.read(entry))
    return {f: sha256((output / f).read_bytes()).hexdigest() for f in sorted(names)}

def prepare(args):
    p = gh(f"repos/{REPO}/pulls/{args.pr}")
    require(p["state"] == "open" and p["base"]["ref"] == "main" and
            p["head"]["repo"]["full_name"] == REPO and p["head"]["sha"] == args.head,
            "PR is not the selected current same-repository head against main")
    w = gh(f"repos/{REPO}/actions/workflows/verify.yml")
    run = gh(f"repos/{REPO}/actions/runs/{args.run}")
    require(run["workflow_id"] == w["id"] and run["event"] == "pull_request" and
            run["conclusion"] == "success" and run["status"] == "completed" and
            run["head_sha"] == args.head and run["head_repository"]["full_name"] == REPO,
            "Build did not pass for the selected PR head")
    require(any(pr["number"] == args.pr for pr in run.get("pull_requests", [])),
            "GitHub run does not attest selected PR")
    jobs = gh(f"repos/{REPO}/actions/runs/{args.run}/jobs?per_page=100")
    passed = {j["name"] for j in jobs["jobs"] if j["conclusion"] == "success"}
    require({"Course, web and MCP", "Android checks and packages"} <= passed,
            "Required web/Android checks did not pass")
    artifacts = gh(f"repos/{REPO}/actions/runs/{args.run}/artifacts?per_page=100")["artifacts"]
    chosen = [a for a in artifacts if a["name"] == f"preview-{args.pr}" and not a["expired"]]
    require(len(chosen) == 1, "Verified preview artifact not found or expired")
    a = chosen[0]
    require(a.get("digest") == "sha256:" + args.digest and a["size_in_bytes"] <= MAX_TOTAL,
            "Digest does not match GitHub's published artifact digest")
    blob = gh(f"repos/{REPO}/actions/artifacts/{a['id']}/zip", raw=True)
    file_hashes = validate_archive(blob, args.digest, args.output)
    record = {"repository": REPO, "pr": args.pr, "run": args.run, "head": args.head,
              "artifact": a["id"], "digest": args.digest, "files": file_hashes}
    args.record.write_text(json.dumps(record, indent=2) + "\n")
    print(f"Verified {len(file_hashes)} files from passing PR #{args.pr}, head {args.head}, artifact SHA-256 {args.digest}.")

def deploy(args):
    # No account provisioning or payment settings: an owner must inspect the full account.
    require(os.getenv("GUIDA_CF_PREVIEW_ENABLED") == "enabled", "Preview is not explicitly enabled")
    reviewed = os.getenv("GUIDA_CF_FREE_REVIEWED_UTC", "")
    try:
        age = (datetime.now(timezone.utc).date() - datetime.strptime(reviewed, "%Y-%m-%d").date()).days
    except ValueError:
        age = -1
    require(0 <= age <= 7, "Recent owner Free-plan confirmation required")
    account = os.getenv("CLOUDFLARE_ACCOUNT_ID", "")
    token = os.getenv("CLOUDFLARE_API_TOKEN", "")
    require(re.fullmatch(r"[a-f0-9]{32}", account) is not None and bool(token),
            "Missing scoped account ID/token")
    require(args.output.is_dir(), "Verified artifact directory not present")
    r = json.loads(args.record.read_text())
    require(r["repository"] == REPO and r["head"] == args.head and r["pr"] == args.pr and
            r["run"] == args.run and r["digest"] == args.digest and set(r["files"]) in (FILES, FILES - {".nojekyll"}),
            "Artifact verification record does not match selected inputs")
    all_files = {f.relative_to(args.output).as_posix() for f in args.output.rglob("*") if f.is_file()}
    require(all_files == set(r["files"]) and not any(f.is_symlink() for f in args.output.rglob("*")),
            "Artifact changed since verification")
    for f, digest in r["files"].items():
        require(sha256((args.output / f).read_bytes()).hexdigest() == digest, "Artifact file digest mismatch")
    # Call only the pre-created Pages project. Refuse Git-linked or non-staging projects.
    url = f"https://api.cloudflare.com/client/v4/accounts/{account}/pages/projects/{PROJECT}"
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            details = json.load(resp)
    except Exception:
        raise SystemExit("Cannot verify the dedicated Cloudflare Pages project; no upload performed")
    project = details.get("result") or {}
    require(details.get("success") and project.get("name") == PROJECT and
            project.get("production_branch") == "staging-only" and not project.get("source") and
            not (project.get("domains") and any(d != PROJECT + ".pages.dev" for d in project["domains"])),
            "Dedicated Direct Upload, staging-only Pages project required")
    # The reviewed CI artifact is inert static data, never executed.
    cli = ROOT / "packaging/cloudflare/node_modules/.bin/wrangler"
    require(cli.is_file(), "Install pinned Wrangler via npm ci --prefix packaging/cloudflare")
    subprocess.run([str(cli), "pages", "deploy", str(args.output.resolve()), "--project-name", PROJECT,
                    "--branch", f"migration-pr-{args.pr}", "--commit-hash", args.head,
                    "--commit-dirty=false"], check=True, env={**os.environ, "WRANGLER_SEND_METRICS": "false"})
    print("Upload completed; inspect the returned immutable preview URL and verify deployed assets before relying on it.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=("prepare", "deploy"))
    parser.add_argument("--pr", required=True, type=int)
    parser.add_argument("--run", required=True, type=int)
    parser.add_argument("--head", required=True)
    parser.add_argument("--digest", required=True, help="Artifact SHA-256 (without sha256: prefix)")
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--record", required=True, type=Path)
    args = parser.parse_args()
    require(args.pr > 0 and args.run > 0 and re.fullmatch(r"[0-9a-f]{40}", args.head)
            and re.fullmatch(r"[0-9a-f]{64}", args.digest), "Invalid verified build coordinates")
    (prepare if args.operation == "prepare" else deploy)(args)

if __name__ == "__main__":
    main()
