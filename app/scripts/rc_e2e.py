import argparse
import concurrent.futures
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCOPE = ROOT / "app" / "docs" / "requirements" / "rc1_scope.txt"
LIVE = ROOT / "app" / "scripts" / "live_walk"
PROFILES = ("my-aws", "my-gcp", "my-uae")
FULL_E2E = ("journey.mjs", ["--phase", "start", "--tables", "{tables}", "--ttfuc"])
SESSION = ["--session", "{session}"]
MVP = ["--", "--uc", "{uc}", "--phase", "build", "--database", "{database}", "--warehouse", "{warehouse}", "--session", "{session}"]
WALKS = {
    "REQ-1589": ("walknew2.mjs", ["--only", "REQ-1589"]),
    "REQ-067": ("walkreq067.mjs", SESSION),
    "REQ-330": ("walkask330.mjs", SESSION),
    "REQ-329": ("mvp_build.mjs", ["req329", *MVP]),
    "REQ-331": ("mvp_build.mjs", ["req331", *MVP, "--grouping", "{grouping}", "--fault"]),
    "REQ-199": ("mvp_build.mjs", ["req199", *MVP, "--grouping", "{grouping}"]),
    "REQ-214": ("walkreq_vibe.mjs", ["--phase", "start", "--uc-title", "{uc}", "--uc-id", "{uc_id}", *SESSION]),
    "REQ-288": ("mvpwalk288.mjs", SESSION),
    "REQ-226": ("walk1146_1151.mjs", ["--inspire"]),
    "REQ-1284": ("walkreq1284.mjs", SESSION),
    "REQ-1591": ("walknew2.mjs", ["--only", "REQ-1591", "--walk-scope", "{nm_scope}"]),
    "REQ-294": ("walkx1.mjs", SESSION),
    "REQ-136": FULL_E2E,
    "REQ-336": FULL_E2E,
    "REQ-1547": ("walkNW5.mjs", ["--row", "REQ-1547", *SESSION]),
    "REQ-1548": FULL_E2E,
    "REQ-1549": ("walkNW5.mjs", ["--row", "REQ-1549", *SESSION]),
    "REQ-1552": ("walk1552.mjs", SESSION),
    "REQ-1540": ("walk1540.mjs", SESSION),
    "REQ-1541": ("walk1541.mjs", SESSION),
    "REQ-1537": ("walkreq1537.mjs", SESSION),
    "REQ-1538": ("walkNW5.mjs", ["--row", "REQ-1538", *SESSION]),
    "REQ-1539": ("journey.mjs", ["--phase", "review", "--session", "{session}", "--wait"]),
    "REQ-1536": ("walkreq1536.mjs", SESSION),
    "REQ-1557": FULL_E2E,
    "REQ-1558": ("walknew2.mjs", ["--only", "REQ-1558"]),
    "REQ-1571": ("walknew2.mjs", ["--only", "REQ-1571"]),
    "REQ-1572": ("walknew2.mjs", ["--only", "REQ-1572", "--walk-scope", "{nm_scope}"]),
    "REQ-1533": ("walknew2.mjs", ["--only", "REQ-1533", "--session", "{foreign_session}", "--owner", "{owner}"]),
    "REQ-1601": ("journey_docs.mjs", SESSION),
    "REQ-1636": FULL_E2E,
}
HEALTH = ("hz14probe.mjs", ["hz14", "--"])


def scope_rows(path=SCOPE):
    rows = []
    for line in pathlib.Path(path).read_text().splitlines():
        if line.startswith("---"):
            break
        if line.strip():
            rows.append(line.strip())
    return rows


def app_name(tag):
    m = re.search(r"rc\.(\d+)$", tag)
    return "inspire-rc" + m.group(1) if m else "inspire-" + re.sub(r"[^a-z0-9]", "", tag.lower())


def plan(tag, params, installer="install_release.py", release="release", assets="assets"):
    app = app_name(tag)
    steps = [{"kind": "build", "profile": PROFILES[0], "row": "-", "argv": [
        "python3", "app/agent/release/build_assets_serverless.py", "submit", "--profile", PROFILES[0], "--ref", tag,
        "&&", "python3", "app/agent/release/build_assets_serverless.py", "fetch", "--profile", PROFILES[0], "--run", "{build_run}", "--folder", "{build_folder}", "--out", assets,
        "&&", "SKIP_BUILD=1", "python3", "app/installer/release.py", "build", "--assets", assets, "--out", release, "--tag", tag]}]
    for p in PROFILES:
        steps.append({"kind": "install", "profile": p, "row": "-", "argv": [
            "python3", installer, "--profile", p, "--release", release, "--folder", f"/Users/{{user}}/inspire-{app}", "--app", app, "--warehouse", "{warehouse}", "--catalog", "{catalog}"]})
    for p in PROFILES:
        steps.append({"kind": "health", "profile": p, "row": "-", "argv": walk_argv(p, app, *HEALTH)})
    own = [r for r in scope_rows() if WALKS[r] != FULL_E2E]
    for i, row in enumerate([*own, "E2E"]):
        script, extra = FULL_E2E if row == "E2E" else WALKS[row]
        p = PROFILES[i % len(PROFILES)]
        steps.append({"kind": "walk", "profile": p, "row": row, "argv": walk_argv(p, app, script, extra)})
    return steps


def walk_argv(profile, app, script, extra):
    return ["python3", "app/scripts/live_walk/submit_walk.py", "--profile", profile, "--app", "{app_url}", "--app-name", app, "--base", "/Workspace/Users/{user}/walks", "--wait", script, script.rsplit(".", 1)[0], *extra]


def fill(argv, values):
    return [re.sub(r"\{(\w+)\}", lambda m: str(values.get(m.group(1), m.group(0))), a) for a in argv]


def unresolved(argv):
    return sorted({m for a in argv for m in re.findall(r"\{(\w+)\}", a)})


def run_walk(step, values, out):
    argv = fill(step["argv"], values)
    done = subprocess.run(argv, capture_output=True, text=True)
    (out / f"{step['row']}_{step['profile']}.log").write_text(done.stdout + done.stderr)
    return step, "PASS" if done.returncode == 0 else "FAIL"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--config", help="JSON: {profile: {warehouse, catalog, database, session, app_url, ...}, \"all\": {uc, tables, owner, ...}}")
    ap.add_argument("--installer", default="install_release.py")
    ap.add_argument("--release", default="release")
    ap.add_argument("--out", default="rc_e2e_out")
    ap.add_argument("--jobs", type=int, default=2)
    a = ap.parse_args(argv)
    cfg = json.loads(pathlib.Path(a.config).read_text()) if a.config else {}
    steps = plan(a.tag, cfg.get("all", {}), a.installer, a.release)
    rows = [s["row"] for s in steps if s["kind"] == "walk"]
    covered = len([r for r in scope_rows() if r in rows or WALKS[r] == FULL_E2E])
    if a.dry_run:
        for s in steps:
            print(f"{s['kind']:7} {s['profile']:7} {s['row']:9} " + " ".join(s["argv"]))
        print("E2E walk also covers " + ",".join(r for r in scope_rows() if WALKS[r] == FULL_E2E))
        print(f"rows covered {covered}/{len(scope_rows())} plus E2E walk; profiles {','.join(PROFILES)}; nothing submitted")
        return 0
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    table = []
    for kind in ("install", "health"):
        for s in (x for x in steps if x["kind"] == kind):
            vals = {**cfg.get("all", {}), **cfg.get(s["profile"], {})}
            if unresolved(fill(s["argv"], vals)):
                table.append((s["kind"], s["profile"], s["row"], "BLOCKED " + ",".join(unresolved(fill(s["argv"], vals)))))
                continue
            if kind == "install":
                r = subprocess.run(fill(s["argv"], vals), capture_output=True, text=True)
                table.append((kind, s["profile"], "-", "PASS" if r.returncode == 0 else "FAIL"))
            else:
                _, v = run_walk(s, vals, out)
                table.append((kind, s["profile"], "-", v))
    if any(v != "PASS" for _, _, _, v in table):
        print("\n".join("\t".join(t) for t in table))
        return 1
    with concurrent.futures.ThreadPoolExecutor(a.jobs * len(PROFILES)) as pool:
        futs = []
        for s in (x for x in steps if x["kind"] == "walk"):
            vals = {**cfg.get("all", {}), **cfg.get(s["profile"], {})}
            miss = unresolved(fill(s["argv"], vals))
            if miss:
                table.append(("walk", s["profile"], s["row"], "BLOCKED " + ",".join(miss)))
            else:
                futs.append(pool.submit(run_walk, s, vals, out))
        table += [("walk", s["profile"], s["row"], v) for s, v in (f.result() for f in futs)]
    text = "\n".join("\t".join(t) for t in table)
    (out / "table.tsv").write_text(text + "\n")
    print(text)
    return 0 if all(t[3] == "PASS" for t in table) else 1


if __name__ == "__main__":
    sys.exit(main())
