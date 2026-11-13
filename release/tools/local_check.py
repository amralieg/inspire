import ast, hashlib, json, os, pathlib, re, sys, tarfile, zipfile


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def notes_scan(path):
    scan = pathlib.Path(__file__).with_name("leak_scan.py")
    tree = ast.parse(scan.read_text(encoding="utf-8"))
    keep = [n for n in tree.body if (isinstance(n, ast.Assign) and any(getattr(t, "id", "") in ("LEAK", "BENIGN") for t in n.targets))]
    ns = {"re": re}
    exec(compile(ast.Module(body=keep, type_ignores=[]), str(scan), "exec"), ns)
    settings = json.loads(pathlib.Path(os.environ["INSPIRE_RC_SETTINGS"]).read_text(encoding="utf-8"))
    extra = re.compile(settings["extra_leak_pattern"])
    reviewed = tuple(settings.get("reviewed_leak_lines") or ())
    text = pathlib.Path(path).read_text(encoding="utf-8")
    hits = []
    for pattern in (ns["LEAK"], extra):
        for m in pattern.finditer(text):
            line = text[max(0, m.start() - 60):m.end() + 60].replace("\n", " ")
            if not any(b in line for b in (*ns["BENIGN"], *reviewed)):
                hits.append(line)
    print(f"notes leak scan {path}: {len(hits)} hit(s)")
    for h in hits[:20]:
        print("   ", h[:240])
    return 1 if hits else 0


def release_check(rel):
    rel = pathlib.Path(rel)
    m = json.loads((rel / "manifest.json").read_text())
    bad = []
    names = sorted(p.name for p in rel.iterdir())
    want = ["inspire-app.zip", "inspire-assets.tar", "inspire_installer.py", "manifest.json"]
    print("files:", names, "OK" if names == want else "BAD")
    if names != want:
        bad.append("file set")
    listed = [m["installer"]] + m["files"]
    for e in listed:
        p = rel / e["name"]
        ok = p.stat().st_size == e["size"] and sha(p) == e["sha256"]
        print("OK  " if ok else "FAIL", e["name"], e["size"], e["sha256"][:16])
        if not ok:
            bad.append(e["name"])
        if "parts" in e:
            bad.append(f"{e['name']}: parts listed")
    z = zipfile.ZipFile(rel / "inspire-app.zip")
    zipped = {c["path"] for c in next(e for e in m["files"] if e["name"] == "inspire-app.zip")["contents"]}
    members = {i.filename for i in z.infolist() if not i.is_dir()}
    print("zip members", len(members), "manifest contents", len(zipped), "match" if members == zipped else "MISMATCH")
    if members != zipped:
        bad.append("zip contents")
    tm = json.loads(tarfile.open(rel / "inspire-assets.tar").extractfile("manifest.json").read())
    print("tar manifest files:", len(tm["files"]), "manifest version", m["version"])
    print("RESULT", "PASS" if not bad else f"FAIL {bad}")
    return 1 if bad else 0


if __name__ == "__main__":
    if sys.argv[1] == "--notes":
        sys.exit(notes_scan(sys.argv[2]))
    sys.exit(release_check(sys.argv[1]))
