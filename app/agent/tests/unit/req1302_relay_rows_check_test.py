import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("relay_rows", APP / "scripts" / "ledger_relay_rows_check.py")
rr = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rr)


def row(req, ask):
    return f"| {req} | 2026-12-15 | {ask} | OPEN |  | ev | check | not in RC2 scope |  | issue | Medium |"


def test_relay_status_rows_are_flagged():
    text = "\n".join(
        [
            row("REQ-1302", "builder report merge7 DONE d3793e647"),
            row("REQ-1305", "builder report walk189o WAITING (script fault fixed)"),
            row("REQ-1308", "builder report walkhighB WAITING <id>"),
            row("REQ-1309", "Relay: walk593b WAITING 06d4639f5, install <id> pending"),
            row("REQ-1311", "Relay: fix585r9 WAITING, walk run <id>, cleanup owed"),
            row("REQ-1312", "REFILL and relays: fix608 DONE, walk189p BLOCKED"),
        ]
    )
    assert [r for _, r in rr.relay_rows(text)] == [
        "REQ-1302", "REQ-1305", "REQ-1308", "REQ-1309", "REQ-1311", "REQ-1312",
    ]


def test_real_defect_rows_pass():
    text = "\n".join(
        [
            row("REQ-1400", "The results table drops a use case when two share a name"),
            row("REQ-1401", "Export button stays disabled after the run is DONE state shown"),
        ]
    )
    assert rr.relay_rows(text) == []


def test_main_exit_code(tmp_path):
    bad = tmp_path / "l.md"
    bad.write_text(row("REQ-1", "Relay: walk1 WAITING") + "\n")
    good = tmp_path / "g.md"
    good.write_text(row("REQ-2", "Fix the filter") + "\n")
    assert rr.main(["x", str(bad)]) == 1
    assert rr.main(["x", str(good)]) == 0


def test_publisher_warns_on_relay_rows(tmp_path):
    import subprocess, sys
    ledger = tmp_path / "ledger.md"
    ledger.write_text(row("REQ-0982", "GO from Coordinator 73: GO ACK, recreate HEARTBEAT") + "\n" + row("REQ-0983", "builder report merge7 DONE d3793e647") + "\n")
    scope = tmp_path / "scope.txt"
    scope.write_text("")
    names = tmp_path / "names.txt"
    names.write_text("zzcustomer\n")
    done = subprocess.run(
        [sys.executable, str(APP / "scripts" / "ledger_publish.py"), "--ledger", str(ledger), "--scope", str(scope), "--out", str(tmp_path / "out.md")],
        capture_output=True, text=True, env={"INSPIRE_LEDGER_PRIVATE_NAMES": str(names), "PATH": "/usr/bin"},
    )
    assert "REQ-0983 is a builder or relay status report" in done.stderr
    assert "REQ-0982 is a builder" not in done.stderr

def test_governance_and_handoff_messages_are_flagged():
    asks = {
        "REQ-1219": "session-rollover: HAND OFF NOW (5 compactions) C81 to C82",
        "REQ-1220": "HEARTBEAT 11:33Z beat during rollover: handed to C82",
        "REQ-1221": "C82 GO ACK: takeover of builders, watcher, queue, merge 2",
        "REQ-1236": "HEARTBEAT; REFILL (D-42): archive finished, merge green",
        "REQ-1238": "REFILL (D-42): archive finished, merge green",
        "REQ-1246": "Governor 07 RECEIVED handoff (governance message)",
        "REQ-1248": "Governor 07: walke2e05 prove alive or close",
        "REQ-1249": "C83 to C84 handoff: resume as coordinator 84",
    }
    text = "\n".join(row(k, v) for k, v in asks.items())
    assert [r for _, r in rr.relay_rows(text)] == list(asks)


def test_product_rows_naming_governor_or_heartbeat_midsentence_pass():
    text = row("REQ-1500", "Show the governor column in the results table and a heartbeat icon")
    assert rr.relay_rows(text) == []
