from test_relay_rows_check import run

ROWS = {
    "REQ-1334": "fix806d partial relay (43d0f6624)",
    "REQ-1335": "Governor 08 relay: fill to 14 with feature-row builders, resume walk408b",
    "REQ-1343": "fix806f DONE relay: run serverless CI on fix/c88_fix806f",
}


def row(rid, state, live):
    return f"| {rid} | 2026-12-15 | {ROWS[rid]} | {state} | In Progress | State as recorded | {live} |\n"


def test_open_relay_wording_rows_without_a_run_id_are_flagged(tmp_path):
    for rid in ROWS:
        out = run(tmp_path, [row(rid, "OPEN", "CI <id> the scratch workspace")])
        assert out.returncode == 1 and out.stdout.startswith(rid + ":"), (rid, out.stdout)


def test_relay_wording_rows_with_a_dispatch_id_or_closed_are_kept(tmp_path):
    for rid in ROWS:
        assert run(tmp_path, [row(rid, "OPEN", "walk189o gated on walk189n_start")]).returncode == 0, rid
        assert run(tmp_path, [row(rid, "DONE", "CI <id> the scratch workspace")]).returncode == 0, rid
