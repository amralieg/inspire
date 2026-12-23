import os
import tarfile

import pytest
from test_serverless_ci import FakeApi, SHA, ci, _runner

TREE = ["app/backend/package.json", "app/backend/test/a.test.js",
        "app/agent/agent/app_shell/web/package.json", "app/agent/agent/app_shell/web/test/a.test.mjs",
        "app/frontend/package.json", "app/frontend/test/ui/a.test.mjs"]


@pytest.mark.parametrize("suite", ["backend", "shell", "frontend"])
def test_c147_with_a_vendored_bundle_each_node_suite_builds_a_job(suite):
    built, api = [], FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite, "--node-bundle"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: TREE,
              bundler=lambda r, s, d, **kw: (built.append((s, kw.get("suite", "backend"))), open(d, "w").close()))
    assert built == [(SHA, suite)] and api.posts


@pytest.mark.parametrize("suite", ["backend", "shell", "frontend"])
def test_c147_without_a_bundle_each_node_suite_is_still_refused(suite):
    with pytest.raises(ValueError, match="GitHub-CI-only"):
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), FakeApi(), lister=lambda repo, sha: TREE)
    assert "GitHub-CI-only" in _runner().node_refusal("shell", lambda n: "/usr/bin/" + n)


def test_c147_each_suite_has_its_own_bundle_name_and_package_dir():
    r = _runner()
    assert len({r.bundle_name(s) for s in ("backend", "shell", "frontend")}) == 3 and r.bundle_name("backend") == "node_bundle.tgz"
    assert r.NODE_PKG_DIR["shell"].endswith("app_shell/web") and r.NODE_PKG_DIR["frontend"] == "app/frontend"


def test_c147_a_suite_bundle_is_extracted_into_its_own_package_dir(tmp_path):
    r = _runner()
    snap = tmp_path / "snap" / "repo.tgz"
    snap.parent.mkdir()
    snap.write_bytes(b"")
    src = tmp_path / "src"
    (src / "node").mkdir(parents=True)
    (src / "node" / "node").write_text("#!/bin/sh\necho v22\n")
    (src / "node_modules" / "dep").mkdir(parents=True)
    (src / "node_modules" / "dep" / "index.js").write_text("")
    with tarfile.open(snap.parent / r.bundle_name("frontend"), "w:gz") as tf:
        tf.add(src / "node", arcname="node")
        tf.add(src / "node_modules", arcname="node_modules")
    pkg, work = tmp_path / "fe", tmp_path / "work"
    pkg.mkdir()
    work.mkdir()
    assert r.use_node_bundle(str(snap), str(work), str(pkg), {"PATH": "/usr/bin:/bin"}) is None
    assert r.use_node_bundle(str(snap), str(work), str(pkg), {"PATH": "/usr/bin:/bin"}, r.bundle_name("frontend")) and (pkg / "node_modules" / "dep" / "index.js").exists()


def test_c147_tests_that_need_a_playwright_browser_are_named_not_runnable(tmp_path):
    (tmp_path / "a.mjs").write_text("import { chromium } from 'playwright'\n")
    (tmp_path / "b.mjs").write_text("import test from 'node:test'\n")
    assert _runner().needs_browser(str(tmp_path), ["a.mjs", "b.mjs"]) == (["b.mjs"], ["a.mjs"])
