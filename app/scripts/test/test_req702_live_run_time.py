import pathlib
import subprocess
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import heartbeat_format as hb  # noqa: E402


def test_must_fail_REQ_702_a_yet_to_come_row_without_the_live_run_time_is_reported():
    assert hb.yet_to_come_problems("| Yet to come | feature A 19:10Z |")
    assert hb.yet_to_come_problems("| Yet to come | feature A, live run soon |")
    assert hb.yet_to_come_problems("| Yet to come | feature A 19:10Z; live run 19:40Z |") == []


def test_must_fail_REQ_702_the_command_line_check_fails_a_reply_with_no_live_run_time(tmp_path):
    bad = tmp_path / "bad.md"
    bad.write_text("| Yet to come | feature A 19:10Z |\nETA DONE 18:40Z\n")
    good = tmp_path / "good.md"
    good.write_text("| Yet to come | feature A 19:10Z; live run 19:40Z |\nETA DONE 18:40Z\n")
    run = lambda f: subprocess.run([sys.executable, str(SCRIPTS / "heartbeat_format.py"), str(f)], capture_output=True, text=True)
    assert run(bad).returncode == 1 and "live run time" in run(bad).stdout
    assert run(good).returncode == 0
