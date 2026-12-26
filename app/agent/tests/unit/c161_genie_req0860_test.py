from pathlib import Path


def test_joined_launch_returns_the_session_id_owned_by_the_board_entry():
    server = Path(__file__).parents[3] / "backend" / "server.js"
    source = server.read_text(encoding="utf-8")
    launch_answered = source[source.index("async function launchAnswered"):source.index("app.get('/api/run/launch/:launchId'")]
    assert "session_id: String(entry.tag || '')" in launch_answered
    assert "session_id: String(args.params['14_session_id'] || '')" not in launch_answered
