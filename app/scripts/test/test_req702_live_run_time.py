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


def test_must_fail_REQ_702_check_reply_itself_reports_the_row_without_a_live_run_time():
    assert hb.check_reply("| Yet to come | feature A 19:10Z |") == ["'Yet to come' row lacks a planned UTC time and a planned live run time: | Yet to come | feature A 19:10Z |"]
    assert hb.check_reply("| Yet to come | feature A 19:10Z; live run 19:40Z |") == []


def test_must_fail_REQ_702_every_unfinished_feature_or_bug_is_listed_in_the_row(tmp_path):
    row = "| Yet to come | REQ-1 19:10Z; live run 19:40Z |"
    assert hb.check_reply(row, unfinished=["REQ-1", "REQ-2"]) == ["unfinished REQ-2 is not listed in the 'Yet to come' row"]
    assert hb.check_reply(row, unfinished=["REQ-1"]) == []
    f = tmp_path / "r.md"
    f.write_text(row + "\n")
    run = lambda *a: subprocess.run([sys.executable, str(SCRIPTS / "heartbeat_format.py"), str(f), *a], capture_output=True, text=True)
    assert run("--unfinished", "REQ-1,REQ-2").returncode == 1 and run("--unfinished", "REQ-1").returncode == 0


def test_must_fail_REQ_702_the_conduct_entry_flags_a_beat_whose_row_has_no_live_run_time():
    import conduct_check as C
    got = C.text_gates("", "Yet to come | REQ-1 19:10Z\n", None, C.date.today())["heartbeat_yet_to_come"]
    assert got and "live run time" in got[0]
    assert C.text_gates("", "Yet to come | REQ-1 19:10Z; live run 19:40Z\n", None, C.date.today())["heartbeat_yet_to_come"] == []


def test_must_fail_REQ_702_the_conduct_gates_flag_an_unfinished_id_missing_from_the_row(tmp_path):
    import json
    import conduct_check as C
    (tmp_path / "beat.txt").write_text("Yet to come | REQ-1 19:10Z; live run 19:40Z\n")
    (tmp_path / "conduct.json").write_text(json.dumps({"unfinished": ["REQ-1", "REQ-2"]}))
    got = C.gates(tmp_path)["heartbeat_yet_to_come"]
    assert got == ["unfinished REQ-2 is not listed in the 'Yet to come' row"]
    (tmp_path / "conduct.json").write_text(json.dumps({"unfinished": ["REQ-1"]}))
    assert C.gates(tmp_path)["heartbeat_yet_to_come"] == []
