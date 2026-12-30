import json
import sys

TAG = "v9.9.9-rc.1"
SOURCES = {"tag": TAG, "app_sha": "a" * 40, "agent_sha": "a" * 40, "version": "9.9.9"}


def _listing(count, latest="v1.0.0"):
    rows = [{"tagName": TAG, "isPrerelease": True, "isLatest": False}]
    rows += [{"tagName": f"v1.{n}.0", "isPrerelease": False, "isLatest": False} for n in range(count - 2, 0, -1)]
    rows.append({"tagName": latest, "isPrerelease": False, "isLatest": True})
    return rows


def _run_publish(release_tool, monkeypatch, listing, *flags):
    release = release_tool.load("rc_release")
    work = release.W22 / TAG
    (work / "release").mkdir(parents=True)
    (work / "sources.json").write_text(json.dumps(SOURCES), encoding="utf-8")
    for name in release.PUBLISHED:
        (work / "release" / name).write_text(name, encoding="utf-8")
    local = {n: f"sha256:{release.sha256_file(work / 'release' / n)}" for n in release.PUBLISHED}
    monkeypatch.setattr(release, "remote_digests", lambda tag, env: dict(local))
    calls = []

    def run(cmd, cwd=None, env=None, network=False, capture=True):
        calls.append(list(cmd))
        if cmd[:3] == ["gh", "api", "user"]:
            return "amralieg\n"
        if cmd[:3] == ["gh", "auth", "token"]:
            return "token\n"
        if cmd[:3] == ["gh", "release", "list"]:
            return json.dumps(listing)
        if cmd[:3] == ["gh", "release", "view"]:
            return json.dumps({"url": "https://example.test/r", "isPrerelease": True})
        return ""
    monkeypatch.setattr(release, "run", run)
    monkeypatch.setattr(release, "leak_scan", lambda *a, **k: [])
    monkeypatch.setattr(release, "check", lambda *a, **k: "")
    monkeypatch.setattr(sys, "argv", ["rc_release.py", TAG, "app", "agent", "--skip-build", *flags])
    release.main()
    return [c for c in calls if c[:3] == ["gh", "release", "delete"]]


def test_more_than_five_releases_delete_the_oldest_non_latest_only_when_asked(release_tool, monkeypatch):
    listing = _listing(7)
    deleted = _run_publish(release_tool, monkeypatch, listing, "--prune-old")
    assert [c[3] for c in deleted] == ["v1.2.0", "v1.1.0"]
    assert all("--cleanup-tag" in c and "--yes" in c for c in deleted)


def test_five_releases_or_fewer_delete_nothing(release_tool, monkeypatch):
    assert _run_publish(release_tool, monkeypatch, _listing(5), "--prune-old") == []


def test_more_than_five_releases_delete_nothing_without_the_flag(release_tool, monkeypatch):
    assert _run_publish(release_tool, monkeypatch, _listing(7)) == []
