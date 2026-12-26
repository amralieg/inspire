from pathlib import Path


def test_a_failed_launch_record_never_cancels_the_launched_run():
    source = (Path(__file__).parents[3] / "backend" / "server.js").read_text()
    body = source.split("async function recordLaunchOrStop", 1)[1].split("// REQ-596", 1)[0]
    assert "/api/2.1/jobs/runs/cancel" not in body
    assert "did not stop the run" in body
