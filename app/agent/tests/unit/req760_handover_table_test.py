"""REQ-760-c27: the hand-over table lists every in-scope ask with SHA and walk verdict; a row without a SHA and a GREEN walk blocks it."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("ledger_publish_handover", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

SHA = "a415b6374"


def row(req, evidence, state="DEV", release="RC2", ask="(Amr, inbox line 17598) ask"):
    return f"| {req} | 2026-12-01 | {ask} | {state} | lane | {evidence} | check | {release} |"


def test_row_without_sha_or_green_walk_blocks():
    text = "\n".join([row("REQ-1", f"dev {SHA}; Walk GREEN w1 2026-12-02"), row("REQ-2", "Walk GREEN w1 2026-12-02"),
                      row("REQ-3", f"dev {SHA}"), row("REQ-4", f"dev {SHA}; Walk AMBER w1 2026-12-02; Re-queue: b")])
    table, blockers = lp.handover_table(text)
    assert [b.split(":")[0] for b in blockers] == ["REQ-2", "REQ-3", "REQ-4"]
    assert f"| 17598 | REQ-1 | {SHA} | GREEN | - |" in table


def test_complete_table_passes_and_out_of_scope_rows_are_ignored():
    text = "\n".join([row("REQ-1", f"{SHA} Walk GREEN w1 2026-12-02; Deviation: wider than asked"),
                      row("REQ-2", "nothing", release="not in RC2 scope"), row("REQ-3", "nothing", state="SUPERSEDED")])
    table, blockers = lp.handover_table(text)
    assert blockers == [] and "wider than asked" in table and "REQ-2" not in table and "REQ-3" not in table


def test_handover_exit_code(tmp_path):
    out = tmp_path / "ledger.md"
    out.write_text(row("REQ-1", "Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--handover", "--out", str(out)]) == 1
    out.write_text(row("REQ-1", f"{SHA} Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--handover", "--out", str(out)]) == 0


def _premerge_handover_calls(tmp_path, tag):
    import subprocess
    line = next(l for l in (APP / "scripts" / "premerge-check.sh").read_text(encoding="utf-8").splitlines() if "--handover" in l)
    stub = tmp_path / "bin"
    stub.mkdir()
    (stub / "python3").write_text(f'#!/bin/sh\necho "$@" >> {tmp_path}/calls\n')
    (stub / "python3").chmod(0o755)
    git = lambda *a: subprocess.run(["git", *a], cwd=tmp_path, check=True, capture_output=True)
    git("init", "-q")
    git("-c", "user.email=a@b", "-c", "user.name=a", "commit", "-q", "--allow-empty", "-m", "x")
    if tag:
        git("tag", tag)
    subprocess.run(["bash", "-c", line], cwd=tmp_path, env={"PATH": f"{stub}:/usr/bin:/bin", "HOME": str(tmp_path)})
    calls = tmp_path / "calls"
    return calls.read_text() if calls.exists() else ""


def test_premerge_check_runs_the_handover_gate_by_default_on_an_rc_commit(tmp_path):
    assert "ledger_publish.py --handover --out docs/requirements/ledger.md" in _premerge_handover_calls(tmp_path, "v1.7.0-rc.1")


def test_premerge_check_skips_the_handover_gate_on_a_commit_that_is_not_an_rc(tmp_path):
    assert _premerge_handover_calls(tmp_path, None) == ""


def test_dev_ref_blocks_a_sha_not_on_dev_and_a_green_walk_without_a_screenshot(tmp_path):
    import subprocess
    git = lambda *a: subprocess.run(["git", *a], cwd=tmp_path, check=True, capture_output=True, text=True)
    git("init", "-q", "-b", "dev")
    git("-c", "user.email=a@b", "-c", "user.name=a", "commit", "-q", "--allow-empty", "-m", "x")
    real = git("rev-parse", "HEAD").stdout.strip()
    lp_repo, lp.REPO = lp.REPO, tmp_path
    try:
        on_dev = lp.sha_on_ref("dev")
        text = "\n".join([row("REQ-1", f"{real} Walk GREEN w1 2026-12-02 screenshot walks/r1.png"), row("REQ-2", f"{SHA} Walk GREEN w1 2026-12-02 screenshot walks/r2.png"),
                          row("REQ-3", f"{real} Walk GREEN w1 2026-12-02")])
        table, blockers = lp.handover_table(text, on_dev)
        assert [b.split(":")[0] for b in blockers] == ["REQ-2", "REQ-3"]
        assert "is not on dev" in blockers[0] and "no screenshot" in blockers[1]
        assert "| Screenshot |" in table and "walks/r1.png" in table
        assert [b.split(":")[0] for b in lp.handover_table(text)[1]] == []
        out = tmp_path / "ledger.md"
        out.write_text(text, encoding="utf-8")
        assert lp.main(["--handover", "--out", str(out), "--dev-ref", "dev"]) == 1
    finally:
        lp.REPO = lp_repo


def test_premerge_check_hands_the_dev_ref_to_the_handover_gate(tmp_path):
    assert "--dev-ref origin/dev" in _premerge_handover_calls(tmp_path, "v1.7.0-rc.1")
