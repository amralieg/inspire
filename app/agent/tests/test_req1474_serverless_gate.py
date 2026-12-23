"""REQ-1474 (High): the per-merge gate runs on serverless suites, not on one serial runner.

The gate submits py in shards over my-aws/my-uae/my-gcp, never my-adp, fails when any suite fails, and says FAIL for the suites
serverless cannot run (shell, frontend: no npm; aarch64 image vs x86 node) instead of crashing. Guards live with the runner; this file names the row.
"""
from test_serverless_ci import (  # noqa: F401
    test_gate_refuses_my_adp_and_an_empty_profile_list,
    test_gate_with_a_failed_suite_exits_non_zero_and_names_the_run,
    test_gate_with_every_suite_successful_exits_zero_with_one_line_per_suite,
    test_gate_reports_a_github_ci_only_suite_as_that_suites_fail_and_still_runs_the_rest,
    test_gate_submit_failure_is_that_suites_fail_and_the_rest_still_run,
    test_gate_no_wait_prints_the_submitted_runs_and_exits_zero,
    test_gate_rejects_an_unknown_suite,
    test_archive_from_a_subdirectory_still_snapshots_the_whole_tree,
    test_full_python_suite_budget_exceeds_the_measured_72_minutes,
)


def test_req1474_a_shipped_node_bundle_is_extracted_and_nothing_is_installed(tmp_path):
    """Fail-first: the runner extracts node_bundle.tgz beside the snapshot (aarch64 node + node_modules) with no download or install."""
    import tarfile
    from test_serverless_ci import _runner
    r = _runner()
    snap = tmp_path / "snap" / "repo.tgz"
    snap.parent.mkdir()
    snap.write_bytes(b"")
    backend = tmp_path / "repo" / "backend"
    backend.mkdir(parents=True)
    work = tmp_path / "work"
    work.mkdir()
    assert r.use_node_bundle(str(snap), str(work), str(backend), {"PATH": "/usr/bin:/bin"}) is None  # must-keep: no bundle, old path decides
    src = tmp_path / "src"
    (src / "node").mkdir(parents=True)
    (src / "node" / "node").write_text("#!/bin/sh\necho v22\n")
    (src / "node_modules" / "dep").mkdir(parents=True)
    (src / "node_modules" / "dep" / "index.js").write_text("")
    with tarfile.open(snap.parent / "node_bundle.tgz", "w:gz") as tf:
        tf.add(src / "node", arcname="node")
        tf.add(src / "node_modules", arcname="node_modules")
    env = r.use_node_bundle(str(snap), str(work), str(backend), {"PATH": "/usr/bin:/bin"})
    assert env["PATH"].startswith(str(work / "bundle" / "node")) and (backend / "node_modules" / "dep" / "index.js").exists()


def test_req1474_submit_with_node_bundle_builds_and_uploads_it_and_accepts_declared_packages():
    """Fail-first: with --node-bundle the backend suite is no longer refused for declared packages; the bundle is built once and uploaded."""
    import pytest
    from test_serverless_ci import FakeApi, SHA, TREE, ci
    tree = TREE + ["app/backend/package.json"]
    built = []
    api = FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend", "--node-bundle"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree,
              bundler=lambda r, s, d: (built.append(s), open(d, "w").close()))
    assert built == [SHA] and api.posts
    api = FakeApi()  # must-fail: without the flag the same tree is still refused, and py never builds a bundle
    with pytest.raises(ValueError, match="GitHub-CI-only"):
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), api, lister=lambda repo, sha: tree)
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py", "--node-bundle"]), FakeApi(),
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree,
              bundler=lambda *a: pytest.fail("py needs no node bundle"))
