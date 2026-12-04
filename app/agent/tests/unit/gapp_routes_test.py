"""The generated app's front end only calls routes its server defines (defect class: front-end call with no server route)."""
import re
from pathlib import Path

SHELL = Path(__file__).resolve().parents[2] / "agent" / "app_shell"
CALL = re.compile(r"""(?:json\(\s*'(GET|POST|PUT|DELETE)',\s*|fetch\(\s*)`?(?:\./api/)?([a-z_]+(?:[/-][a-z_]+)*)""")
FETCH = re.compile(r"""fetch\(`\./api/([a-z_]+(?:/[a-z_]+)*)""")


def front_end_routes():
    found = set()
    for f in (SHELL / "web" / "src").rglob("*.js*"):
        text = f.read_text()
        for m in re.finditer(r"""json\(\s*'(GET|POST|PUT|DELETE)',\s*[`']([a-z_]+(?:/[a-z_-]+)*)""", text):
            found.add((m.group(1), m.group(2)))
        for m in FETCH.finditer(text):
            found.add(("GET", m.group(1)))
    found.discard(("GET", ""))
    return found


def server_text():
    return "".join(f.read_text() for f in (SHELL / "server").glob("*.py"))


def test_every_front_end_call_has_a_server_route():
    server = server_text()
    calls = front_end_routes()
    assert len(calls) > 50
    missing = sorted(f"{m} {p}" for m, p in calls if not re.search(rf"""\(\s*"{m}"\s*,\s*"{re.escape(p)}"\s*\)|"{re.escape(p)}"\s*:""", server))
    assert not missing, missing
