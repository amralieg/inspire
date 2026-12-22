import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_waiting_relay_naming_a_watched_run_passes():
    assert g.waiting_relay_violations([{"builder": "walk620j", "state": "WAITING", "run_id": "r5"}, {"builder": "x", "state": "DONE"}], ["r5"]) == []


def test_a_waiting_relay_with_no_run_id_or_an_unwatched_run_is_flagged():
    relays = [{"builder": "walk620j", "state": "WAITING"}, {"builder": "b", "state": "WAITING", "run_id": "r9"}]
    assert g.waiting_relay_violations(relays, ["r5"]) == ["walk620j: WAITING relayed with no run id", "b: run r9 not in the watcher"]
