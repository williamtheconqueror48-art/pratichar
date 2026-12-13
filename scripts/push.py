#!/usr/bin/env python3
"""Push PRATICHAR to github.com/williamtheconqueror48-art/pratichar via
the Git Data API (plain git push does not work in this workspace).
Creates the repo if missing, sets the PRATICHAR description, pushes all
files minus build artifacts as one commit to refs/heads/main.

Usage: python3 scripts/push.py ["commit message"]
"""
import base64
import json
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

ROOT = Path(__file__).resolve().parent.parent
REPO = "williamtheconqueror48-art/pratichar"
DESCRIPTION = ("PRATICHAR: espionage case law, made checkable. 401 publicly documented "
               "espionage cases classified on one tradecraft taxonomy, distributions "
               "formalised in Lean 4 - detected cases only, survivorship bias stated.")
SKIP_DIRS = {"node_modules", ".next", ".git", "out", ".lake", ".vercel", "__pycache__", "__pycache__"}
SKIP_FILES = {".DS_Store", "tsconfig.tsbuildinfo"}


def api(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"https://api.github.com{path}", data=data, method=method)
    req.add_header("User-Agent", "pratichar-push/1.0")
    req.add_header("Accept", "application/vnd.github+json")
    if data:
        req.add_header("Content-Type", "application/json")
    add_surrogate_to_request(req, "custom.github", allowed_hosts=["api.github.com"])
    with urllib.request.urlopen(req, timeout=180) as resp:
        return read_json_response(resp)


def main():
    message = sys.argv[1] if len(sys.argv) > 1 else "PRATICHAR: delimitation, made checkable"
    try:
        repo = api("GET", f"/repos/{REPO}")
        print("repo exists:", repo["full_name"], "| description:", repo.get("description"))
    except Exception as e:
        if "404" not in str(e):
            raise
        repo = api("POST", "/user/repos", {
            "name": "pratichar", "private": False,
            "description": DESCRIPTION, "auto_init": False,
        })
        print("repo created:", repo["full_name"])
    if repo.get("description") != DESCRIPTION:
        repo = api("PATCH", f"/repos/{REPO}", {"description": DESCRIPTION})
        print("description set:", repo.get("description"))

    # Git Data API refuses blobs on an empty repo (409); seed one commit.
    try:
        api("GET", f"/repos/{REPO}/git/ref/heads/main")
    except Exception:
        api("PUT", f"/repos/{REPO}/contents/.gitkeep", {
            "message": "Initialise PRATICHAR",
            "content": base64.b64encode(b"").decode(),
        })
        print("seeded initial commit")
    files = []
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if any(part in SKIP_DIRS for part in rel.parts) or rel.name in SKIP_FILES:
            continue
        files.append(rel)
    print(f"{len(files)} files")
    entries = []
    for rel in files:
        data = (ROOT / rel).read_bytes()
        blob = api("POST", f"/repos/{REPO}/git/blobs",
                   {"content": base64.b64encode(data).decode(), "encoding": "base64"})
        entries.append({"path": str(rel), "mode": "100644", "type": "blob", "sha": blob["sha"]})
    tree = api("POST", f"/repos/{REPO}/git/trees", {"tree": entries})
    parents = []
    try:
        ref = api("GET", f"/repos/{REPO}/git/ref/heads/main")
        parents = [ref["object"]["sha"]]
    except Exception:
        pass
    commit = api("POST", f"/repos/{REPO}/git/commits",
                 {"message": message, "tree": tree["sha"], "parents": parents})
    if parents:
        api("PATCH", f"/repos/{REPO}/git/refs/heads/main",
            {"sha": commit["sha"], "force": False})
    else:
        api("POST", f"/repos/{REPO}/git/refs",
            {"ref": "refs/heads/main", "sha": commit["sha"]})
    print("pushed", commit["sha"][:10], "->", f"https://github.com/{REPO}")
    check = api("GET", f"/repos/{REPO}")
    print("verified description:", check.get("description"))


if __name__ == "__main__":
    main()
