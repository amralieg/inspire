import pathlib
import re
import subprocess


def test_the_req1244_walk_plan_runs_wizard_review_and_value_rows_at_both_viewports_with_scripts_that_exist():
    root = pathlib.Path(__file__).resolve().parents[2]
    plan = root / "walks" / "c157_wp_adp"
    assert "REQ-1244" in (plan / "rows.txt").read_text().split()
    out = subprocess.run(["bash", str(plan / "walk_adp.sh"), "--dry-run", "--row", "REQ-1244"], capture_output=True, text=True, env={"PATH": "/usr/bin:/bin", "MVP_URL": "https://mvp.example"}).stdout
    steps = [l.split()[1:] for l in out.splitlines() if l.strip().startswith("step:")]
    assert not any(s[0] == "BLOCKED" for s in steps)
    for script in ("mvp.mjs", "journey.mjs", "mvpvalue.mjs"):
        assert (root / "scripts" / "live_walk" / script).is_file()
        vps = {m.group(1) for s in steps if s[0] == script for m in [re.search(r"--vp (\w+)", " ".join(s))] if m}
        assert vps == {"desktop", "laptop"}, script
    assert any("--phase review" in " ".join(s) for s in steps)
