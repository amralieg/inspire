import pathlib
import subprocess


def test_the_req0859_walk_plan_runs_two_discovers_then_the_documents_check_with_scripts_that_exist():
    root = pathlib.Path(__file__).resolve().parents[2]
    plan = root / "walks" / "c157_wp_adp"
    assert "REQ-0859" in (plan / "rows.txt").read_text().split()
    out = subprocess.run(["bash", str(plan / "walk_adp.sh"), "--dry-run", "--row", "REQ-0859"], capture_output=True, text=True, env={"PATH": "/usr/bin:/bin"}).stdout
    steps = [l.split()[1:] for l in out.splitlines() if l.strip().startswith("step:")]
    assert steps and not any(s[0] == "BLOCKED" for s in steps)
    assert [s[0] for s in steps][-1] == "walkdocsexport404.mjs"
    assert [s[0] for s in steps].count("journey.mjs") >= 2
    for script in {s[0] for s in steps}:
        assert (root / "scripts" / "live_walk" / script).is_file()


def test_the_documents_check_walks_run_1_of_the_two_discovers_not_the_fixture_session():
    root = pathlib.Path(__file__).resolve().parents[2]
    plan = root / "walks" / "c157_wp_adp"
    fixture = (plan / "fixtures" / "params.env").read_text()
    sh = lambda *a: subprocess.run(["bash", str(plan / "walk_adp.sh"), "--dry-run", "--row", "REQ-0859", *a], capture_output=True, text=True, env={"PATH": "/usr/bin:/bin"})
    last = [l for l in sh("--run1", "RUN-ONE-SESSION").stdout.splitlines() if "walkdocsexport404.mjs" in l][-1]
    assert "--session RUN-ONE-SESSION" in last
    live = subprocess.run(["bash", str(plan / "walk_adp.sh"), "--row", "REQ-0859", "--app", "u", "--sha", "s"], capture_output=True, text=True, env={"PATH": "/usr/bin:/bin"})
    assert live.returncode == 2 and "--run1" in live.stderr
    assert "SESSION=" in fixture
